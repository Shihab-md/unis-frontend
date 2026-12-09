import { useLanguage } from "../../i18n/LanguageContext";
import { translateInvoiceBilling } from "../../i18n/invoiceBillingText";
import React, { useEffect, useState } from "react";
import SummaryCard from "./SummaryCard";
import CommonHeader from "./CommonHeader";
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext'
import { PERMISSIONS } from '../../auth/permissions'
import { isHqAccountsRole } from '../../auth/roles'
import { getBaseUrl, handleRightClickAndFullScreen, getSpinner, LinkIcon, showSwalAlert } from '../../utils/CommonHelper'
import { FaCalculator, FaRegMoneyBillAlt, FaCheck, FaRegClock, FaRegListAlt, FaPlayCircle } from "react-icons/fa";
import axios from 'axios'
import { useNavigate } from "react-router-dom";

const AccountsPage = () => {

  // To prevent right-click AND For FULL screen view.
  useEffect(() => {
    handleRightClickAndFullScreen();
  }, []);;

  const [summary, setSummary] = useState(null)
  const navigate = useNavigate()
  const { user, can } = useAuth()
  const { language, tr } = useLanguage()

  const role = String(user?.role || "").toLowerCase();
  const canAccounts = can(PERMISSIONS.ACCOUNTS_VIEW);
  const financeRole = ["superadmin", "hqadmin", "accountant"].includes(role);
  const canPayroll = financeRole && can(PERMISSIONS.PAYROLL_VIEW);
  const canTaReview = financeRole && can(PERMISSIONS.TA_REVIEW_VIEW);
  const canOpenAccounts = canAccounts || canPayroll || canTaReview;
  const isHqAccounts = isHqAccountsRole(role);

  if (!canOpenAccounts) {
    return (
      <div className="p-7 pt-3">
        <CommonHeader userName={user?.name || ""} title="Accounts" />
        <div className="mx-auto mt-8 max-w-xl rounded-md border border-rose-200 bg-rose-50 p-4 text-center text-sm text-rose-700">
          Accounts are not available for this role.
        </div>
      </div>
    );
  }

  return (
    <div className="p-7 pt-3 items-center justify-center rounded-lg h-9/10">
      <CommonHeader userName={user?.name || ""} title="Accounts" />
      <div className="content-center rounded-lg grid grid-cols-1 md:grid-cols-4 lg:grid-cols-4 gap-10 lg:gap-14 mt-7 lg:mt-16 flex rounded-lg">

        {canAccounts && can(PERMISSIONS.ACCOUNTS_SCHOOL_INVOICES_VIEW) ?
          <Link to="/dashboard/fees" >
            <SummaryCard
              icon={<FaRegMoneyBillAlt />}
              text="Invoice Payments"
              number="*"
              color="bg-purple-500"
            />
          </Link> : null}

        {canAccounts && can(PERMISSIONS.ACCOUNTS_HQ_REVIEW_VIEW) ?
          <Link to="/dashboard/hq/fees" >
            <SummaryCard
              icon={<FaCheck />}
              text="For Approval"
              number="*"
              color="bg-blue-500"
            />
          </Link> : null}

        {canAccounts && can(PERMISSIONS.ACCOUNTS_BATCH_HISTORY_VIEW) ?
          <Link to="/dashboard/fees/sent-to-hq" >
            <SummaryCard
              icon={<FaRegListAlt />}
              text={isHqAccounts ? "Received Batches" : "Sent Batches"}
              number="*"
              color="bg-teal-500"
            />
          </Link> : null}

        {canAccounts && can(PERMISSIONS.ACCOUNTS_HQ_PENDING_INVOICES_VIEW) ?
          <Link to="/dashboard/hq/pending-invoices" >
            <SummaryCard
              icon={<FaRegClock />}
              text="Pending Invoices"
              number="*"
              color="bg-pink-500"
            />
          </Link> : null}

        {canAccounts && ["superadmin", "hqadmin"].includes(role) && can(PERMISSIONS.ACCOUNTS_INVOICE_CANCEL_VIEW) ?
          <Link to="/dashboard/accounts/cancel-invoices"><SummaryCard icon={<FaRegClock />} text={translateInvoiceBilling("Cancel Invoices", language, tr)} number="*" color="bg-rose-600" /></Link> : null}
        {canPayroll ?
          <Link to="/dashboard/accounts/payroll" >
            <SummaryCard
              icon={<FaCalculator />}
              text="Payroll"
              number="*"
              color="bg-cyan-500"
            />
          </Link> : null}
        {canTaReview ?
          <Link to="/dashboard/accounts/ta-approvals">
            <SummaryCard icon={<FaCheck />} text="TA Approvals" number="*" color="bg-indigo-500" />
          </Link> : null}
        {/*
        {(role === "superadmin" || role === "hquser") && can(PERMISSIONS.ACCOUNTS_HQ_MIGRATION_RUN) ?
          <Link to="/dashboard/hq/fees/migration" >
            <SummaryCard
              icon={<FaPlayCircle />}
              text="Migration Paid"
              number="*"
              color="bg-emerald-500"
            />
          </Link> : null}
*/}
      </div>
    </div>
  );
};

export default AccountsPage;
