import { openPreservedFilterPopup } from '../common/PreservedFilterPopup';
import { readPopupFilters, savePopupFilters, popupFilterValue } from '../../utils/popupFilterStorage';
import SchoolReportActions from './SchoolReportActions';
import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { columns, SchoolButtons, SchoolCard, conditionalRowStyles } from '../../utils/SchoolHelper'
import DataTable from 'react-data-table-component'
import axios from 'axios'
import { useAuth } from '../../context/AuthContext'
import { isGlobalHqReadRole } from "../../auth/roles";
import { PERMISSIONS } from '../../auth/permissions'
import { AutoText, useLanguage } from '../../i18n/LanguageContext';
import { FaTasks } from 'react-icons/fa';
import { getBaseUrl, handleRightClickAndFullScreen, getSpinner, checkAuth, LinkIcon, showSwalAlert, getFilterGif } from '../../utils/CommonHelper'

const POPUP_KEYS = {'supervisorId': 'supervisorId', 'districtStateId': 'districtStateId', 'status': 'schStatus', 'q': 'popupFilter:school:search'};

// An unavailable lookup must not replace the filter with a second SweetAlert.
const fetchLookup = async (path, key, signal) => {
  const {data} = await axios.get((await getBaseUrl()).toString() + path, {
    headers: {Authorization: 'Bearer ' + localStorage.getItem('token')},
    timeout: 8000, signal,
  });
  if (!data?.success || !Array.isArray(data[key])) throw new Error(key);
  return data[key].filter(item => item?._id);
};

const List = () => {
  const { tr, direction, fontFamily } = useLanguage();

  // To prevent right-click AND For FULL screen view.
  useEffect(() => {
    handleRightClickAndFullScreen();
  }, []);;

  const readReportFilters = () => ({supervisorId:popupFilterValue('supervisorId'),districtStateId:popupFilterValue('districtStateId'),status:popupFilterValue('schStatus')});
  const [reportFilters,setReportFilters]=useState(readReportFilters);
  const [searchText,setSearchText]=useState(() => readPopupFilters(POPUP_KEYS).q);
  const [schoolsLoaded,setSchoolsLoaded]=useState(false);
  const [schools, setSchools] = useState([])
  const [schLoading, setSchLoading] = useState(false)
  const [filtering, setFiltering] = useState(false)
  const [filteredSchool, setFilteredSchools] = useState(null)
  const [supervisors, setSupervisors] = useState([]);
  const [districtStates, setDistrictStates] = useState([]);
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const canFilter = isGlobalHqReadRole(user.role);
  const requestRef = useRef(0);
  const lookupRef = useRef(null);
  const opening = useRef(false);
  const [openingFilter, setOpeningFilter] = useState(false);

  // Reuse the same in-flight request for each lookup. Retry failed loads on
  // the next open; never retain them across users or unmounted pages.
  useEffect(() => {
    if (!canFilter || checkAuth("schoolsList") === "NO") return;
    const controller = new AbortController();
    const cache = new Map();
    const lookup = (path, key, setItems) => {
      if (!cache.has(key)) {
        cache.set(key, fetchLookup(path, key, controller.signal).then(items => {
          if (!controller.signal.aborted) setItems(items);
          return items;
        }).catch(() => {
          cache.delete(key);
          return null;
        }));
      }
      return cache.get(key);
    };
    const load = () => Promise.all([
      lookup('supervisor/fromCache/', 'supervisors', setSupervisors),
      lookup('districtState/fromCache/', 'districtStates', setDistrictStates),
    ]);
    lookupRef.current = load;
    load();
    return () => {
      lookupRef.current = null;
      controller.abort();
      opening.current = false;
    };
  }, [canFilter, user._id]);

  const openFilterPopup = async () => {
    const load = lookupRef.current;
    if (!load || opening.current) return;
    opening.current = true;
    setOpeningFilter(true);
    try {
      const [people, locations] = await load();
      if (load !== lookupRef.current) return;
      setOpeningFilter(false);
      const values = {...readPopupFilters(POPUP_KEYS),q:searchText};
      const choices=labels=>labels.map(label=>({value:label,label:tr(label)}));
      const next = await openPreservedFilterPopup({
        fields:[
        {key:'supervisorId',label:people ? 'Supervisor' : tr('Supervisor') + ' — ' + tr('Error!'),
          disabled:!people, options:(people || []).map(item=>({value:String(item._id),label:[item.supervisorId,item.userId?.name].filter(Boolean).join(' : ')}))},
        {key:'districtStateId',label:locations ? 'District & State' : tr('District & State') + ' — ' + tr('Error!'),
          disabled:!locations, options:(locations || []).map(item=>({value:String(item._id),label:[item.district,item.state].filter(Boolean).join(', ')}))},
        {key:'status',label:'Status',options:choices(['Active','In-Active'])},
        ],values,defaults:Object.fromEntries(Object.keys(POPUP_KEYS).map(key=>[key,''])),tr,direction,fontFamily,
      });
      if(!next || load !== lookupRef.current)return;
      savePopupFilters(POPUP_KEYS,next,'schools');
      setSearchText(next.q);
      if(Object.keys(POPUP_KEYS).some(key=>key!=='q' && next[key]))await getFilteredSchools();
      else await getSchools();
    } catch(error) {
      if (load === lookupRef.current) showSwalAlert('Error!',error?.response?.data?.error || tr('Error!'),'error');
    } finally {
      if (load === lookupRef.current) {
        opening.current = false;
        setOpeningFilter(false);
      }
    }
  };

  const onSchoolDelete = () => getFilteredSchools();

  const getFilteredSchools = async () => {
    const request=++requestRef.current;
    const requestedFilters=readReportFilters();
    setFiltering(true)
    try {
      const responnse = await axios.get(
        (await getBaseUrl()).toString() + "school/bySchFilter/"
        + (requestedFilters.supervisorId||'null') + "/"
        + (requestedFilters.districtStateId||'null') + "/"
        + (requestedFilters.status||'null'),
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      if (request!==requestRef.current)return;
      if (responnse.data.success) {
        let sno = 1;
        //const data = await responnse.data.schools.map((sch) => ({
        const data = await responnse.data.schools.map((sch) => ({
          _id: sch._id,
          sno: sno++,
          code: sch.code,
          name: sch.nameEnglish,
          nameArabic: sch.nameArabic,
          nameNative: sch.nameNative,
          address: sch.address,
          city: sch.city,
          landmark: sch.landmark,
          districtState: sch.districtStateId ? sch.districtStateId?.district + ", " + sch.districtStateId?.state : "",
          active: sch.active,
          incharge1: sch.incharge1,
          incharge1Number: sch.incharge1Number,
          supervisorId: sch.supervisorId?.supervisorId,
          supervisorName: sch.supervisorId?.userId?.name,
          studentAcademicYear: sch.studentAcademicYear, studentCount: sch.studentCount ? sch.studentCount : 0,
          studentCountsByCourse: sch.studentCountsByCourse && sch.studentCountsByCourse?.length > 0 ? sch.studentCountsByCourse : [],
          employeeCount: sch.employeeCount ? sch.employeeCount : 0,
          employeeCountsByRole: sch.employeeCountsByRole && sch.employeeCountsByRole?.length > 0 ? sch.employeeCountsByRole : [],
          action: (<SchoolButtons Id={sch._id} onSchoolDelete={onSchoolDelete} />),
        }));
        setSchools(data);
        setSchoolsLoaded(true);
        setReportFilters(requestedFilters);
        setFilteredSchools(data)
        localStorage.removeItem('schools');
        localStorage.setItem('schools', JSON.stringify(responnse.data));
      }

    } catch (error) {
      console.log(error.message)
      if (error.response && !error.response.data.success) {
        showSwalAlert("Error!", error.response.data.error, "error");
        //  navigate("/dashboard");
      }
    } finally {
      if(request===requestRef.current){setFiltering(false);setSchLoading(false);}
    }
  }

  //  if (filtering) {
  //    return getSpinner();
  //  }

  useEffect(() => {

    // Authenticate the User.
    if (checkAuth("schoolsList") === "NO") {
      showSwalAlert("Error!", "User Authorization Failed!", "error");
      navigate("/login");
      return;
    }

    const fetchSchools = async () => {
      setSchLoading(true)


      if (['supervisorId','districtStateId','schStatus'].some(popupFilterValue)) {
        console.log("111")
        getFilteredSchools();
      } else {
        console.log("222")
        getSchools();
      }
    }
    fetchSchools();
  }, []);

  const getSchools = async () => {
    const request=++requestRef.current;


      try {
        setFilteredSchools(null);
        const responnse = await axios.get(
          (await getBaseUrl()).toString() + "school",
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
              //  'X-U-R': user.role,
              //  'X-U-I': user._id,
            },
          }
        );
        if (request!==requestRef.current)return;
      if (responnse.data.success) {
          let sno = 1;
          const data = await responnse.data.schools.map((sch) => ({
            _id: sch._id,
            sno: sno++,
            code: sch.code,
            name: sch.nameEnglish,
            nameArabic: sch.nameArabic,
            nameNative: sch.nameNative,
            address: sch.address,
            city: sch.city,
            landmark: sch.landmark,
            districtState: sch.districtStateId ? sch.districtStateId?.district + ", " + sch.districtStateId?.state : "",
            active: sch.active,
            incharge1: sch.incharge1,
            incharge1Number: sch.incharge1Number,
            supervisorId: sch.supervisorId?.supervisorId,
            supervisorName: sch.supervisorId?.userId?.name,
            studentAcademicYear: sch.studentAcademicYear, studentCount: sch.studentCount ? sch.studentCount : 0,
            studentCountsByCourse: sch.studentCountsByCourse && sch.studentCountsByCourse?.length > 0 ? sch.studentCountsByCourse : [],
            employeeCount: sch.employeeCount ? sch.employeeCount : 0,
            employeeCountsByRole: sch.employeeCountsByRole && sch.employeeCountsByRole?.length > 0 ? sch.employeeCountsByRole : [],
            action: (<SchoolButtons Id={sch._id} onSchoolDelete={onSchoolDelete} />),
          }));
          setSchools(data);
        setSchoolsLoaded(true);
          setReportFilters({supervisorId:'',districtStateId:'',status:''});
          setFilteredSchools(data)
          localStorage.removeItem('schools');
          localStorage.setItem('schools', JSON.stringify(responnse.data));
        }
      } catch (error) {
        if (error.response && !error.response.data.success) {
          showSwalAlert("Error!", error.response.data.error, "error");
          navigate("/dashboard");
        }
      } finally {
        if(request===requestRef.current){setSchLoading(false);setFiltering(false);}
      }
  }

  const handleFilter = event => { const q=event.target.value;setSearchText(q);savePopupFilters({q:POPUP_KEYS.q},{q}); };
  useEffect(() => {
    if(!schoolsLoaded)return;
    const query=searchText.trim().toLowerCase();
    setFilteredSchools(schools.filter(school => !query || ['code','name','address','districtState','city','active','supervisorId','supervisorName'].some(key => String(school[key]??'').toLowerCase().includes(query))));
  },[schools,searchText,schoolsLoaded]);

  if (!filteredSchool) {
    return getSpinner();
  }

  return (
    <div dir={direction} style={{ fontFamily }} className="p-3 lg:p-5 bg-repeat mt-1 lg:mt-5">
      <div className="text-center">
        <AutoText as="h3" text={tr("Manage Niswans")} variant="heading" className="font-bold px-5 py-0 text-gray-600" />
        <p className='text-xs sm:text-sm justify-center text-rose-700'>
          ({tr("Records Count")} : {filteredSchool ? filteredSchool.length : 0})
        </p>
      </div>

      <div className="flex flex-wrap justify-between items-center gap-y-2 mt-5 relative">
        {LinkIcon("/dashboard", "Back")}

        <div className="min-w-0 flex-1 lg:flex-none lg:w-1/2 rounded flex lg:border lg:shadow-lg rounded-md justify-between items-center relative lg:bg-[url(/bg-img.jpg)]">
          <div className={`w-full min-w-0 text-md flex justify-center items-center pl-2 rounded-l-md`}>
            <input
              type="text"
              placeholder={tr("Search")}
              className="w-full min-w-0 px-3 py-0.5 border rounded shadow-md justify-center ml-1 lg:ml-0 mr-3 lg:mr-0"
              value={searchText}
              onChange={handleFilter}
            />
          </div>
          <div className="hidden lg:block p-1 mt-0.5 rounded-md items-center justify-center ">
            {LinkIcon("#", "Search")}
          </div>
        </div>

        {canFilter ?
          <button type="button" className="mr-3 inline-flex items-center justify-center" onClick={openFilterPopup}
            disabled={openingFilter || filtering} aria-busy={openingFilter} title={tr('Filter')} aria-label={tr('Filter')}>
            <FaTasks aria-hidden="true" className="text-3xl lg:text-4xl text-fuchsia-500 bg-white rounded shadow-lg border-2 border-fuchsia-700 p-1 lg:p-1.5 hover:-translate-y-0.5" />
            {openingFilter && <span role="status" className="text-xs">{tr('Loading...')}</span>}
          </button>
          : null}

        <SchoolReportActions filters={{...reportFilters,search:searchText.trim()}} loading={schLoading||filtering} />

        {can(PERMISSIONS.NISWAN_CREATE) ?
          LinkIcon("/dashboard/add-school", "Add")
          : null}
      </div>

      {(localStorage.getItem('supervisorId') != null && localStorage.getItem('supervisorId') != 'null')
        || (localStorage.getItem('districtStateId') != null && localStorage.getItem('districtStateId') != 'null')
        || (localStorage.getItem('schStatus') != null && localStorage.getItem('schStatus') != 'null') ?
        <div className='grid lg:flex mt-3 lg:mt-3 mb-2 text-xs text-lime-600 items-center justify-center'>
          <p className='lg:mr-3 justify-center text-center'>{tr("Filter Applied:")} </p>

          <p>{localStorage.getItem('supervisorId') != null && localStorage.getItem('supervisorId') != 'null' ?
            <span className='text-blue-500'>{tr("Supervisor")}: <span className='text-gray-500'>
              {supervisors.filter(supervisor => supervisor._id === localStorage.getItem('supervisorId')).map(supervisor => [supervisor.supervisorId,supervisor.userId?.name].filter(Boolean).join(' : ')) + ", "}
            </span></span> : null}</p>

          <p className='lg:ml-3'>{localStorage.getItem('districtStateId') != null && localStorage.getItem('districtStateId') != 'null' ?
            <span className='text-blue-500'>{tr("District & State")}: <span className='text-gray-500'>
              {districtStates.filter(districtState => districtState._id === localStorage.getItem('districtStateId')).map(districtState => districtState.district + ", " + districtState.state) + ", "}
            </span></span> : null}</p>

          <p className='lg:ml-3'>{localStorage.getItem('schStatus') != null && localStorage.getItem('schStatus') != 'null' ?
            <span className='text-blue-500'>{tr("Status")}: <span className='text-gray-500'>
              {tr(localStorage.getItem('schStatus'))}</span></span> : null}</p>

        </div>
        : <div className='flex mt-3 lg:mt-7'></div>}

      {filtering ?
        getFilterGif() :
        (
          <>
            {/* Mobile / Tablet */}
            <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
              {filteredSchool.map((row) => (
                <SchoolCard key={row._id} row={row} />
              ))}
            </div>

            {/* Desktop */}
            <div className="hidden lg:block">
              <DataTable
                columns={columns}
                data={filteredSchool}
                showGridlines
                highlightOnHover
                striped
                responsive
                conditionalRowStyles={conditionalRowStyles}
              />
            </div>
          </>
        )}
    </div>
  )
}

export default List
