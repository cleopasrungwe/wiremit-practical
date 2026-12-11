
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  Clock3,
  CreditCard,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Send,
  ShieldCheck,
  Users,
  Wallet,
  X,
  Eye,
  EyeOff,
} from "lucide-react";
import "./App.css";

const API_URL = "http://localhost:8000";

const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(Number(value || 0));

const dateLabel = (value) =>
  value
    ? new Date(value).toLocaleString("en", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      typeof data.detail === "string"
        ? data.detail
        : `Request failed with status ${response.status}`
    );
  }

  return data;
}

function validateAmount(value) {
  if (!value.trim()) return "Please enter an amount.";

  if (!/^\d+(\.\d{1,2})?$/.test(value)) {
    return "Enter a valid amount with up to 2 decimal places.";
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) return "Please enter a valid number.";
  if (parsed < 10) return "Minimum transfer amount is $10.00.";
  if (parsed > 1000) return "Maximum transfer amount is $1,000.00.";

  return "";
}

function App() {
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [recipients, setRecipients] = useState([]);
  const [transfers, setTransfers] = useState([]);

  const [amount, setAmount] = useState("");
  const [amountError, setAmountError] = useState("");
  const [recipientId, setRecipientId] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [cancellingId, setCancellingId] = useState(null);
  const [transferToCancel, setTransferToCancel] = useState(null);
  const [successTransfer, setSuccessTransfer] = useState(null);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activePage, setActivePage] = useState("Overview");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Demo login state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");

  const selectedCustomer = customers.find(
    (customer) => String(customer.id) === String(customerId)
  );

  const numericAmount = Number(amount);

  const fee =
    amount && Number.isFinite(numericAmount) && numericAmount > 0
      ? Math.max(2, numericAmount * 0.03)
      : 0;

  const total = (Number.isFinite(numericAmount) ? numericAmount : 0) + fee;

  const filteredTransfers = useMemo(() => {
    if (statusFilter === "ALL") return transfers;
    return transfers.filter((transfer) => transfer.status === statusFilter);
  }, [transfers, statusFilter]);

  const totalSent = transfers
    .filter((transfer) => transfer.status === "PAID")
    .reduce((sum, transfer) => sum + Number(transfer.amount), 0);

  const pendingCount = transfers.filter(
    (transfer) => transfer.status === "PENDING"
  ).length;

  async function loadCustomerData(id) {
    if (!id) return;

    try {
      const [recipientData, transferData] = await Promise.all([
        apiRequest(`/customers/${id}/recipients`),
        apiRequest(`/customers/${id}/transfers`),
      ]);

      setRecipients(recipientData);
      setTransfers(transferData);

      setRecipientId((current) =>
        recipientData.some((recipient) => String(recipient.id) === current)
          ? current
          : recipientData.length
            ? String(recipientData[0].id)
            : ""
      );
    } catch (err) {
      setError(err.message || "Unable to load customer data.");
    }
  }

  useEffect(() => {
    async function initialise() {
      try {
        setLoading(true);

        const data = await apiRequest("/customers");
        setCustomers(data);

        if (data.length > 0) {
          setCustomerId(String(data[0].id));
          await loadCustomerData(data[0].id);
        }
      } catch (err) {
        setError(
          `${err.message}. Make sure the Wiremit API is running at ${API_URL}.`
        );
      } finally {
        setLoading(false);
      }
    }

    initialise();
  }, []);

  useEffect(() => {
    if (customerId) {
      loadCustomerData(customerId);
      setError("");
    }
  }, [customerId]);

  async function refreshData() {
    if (!customerId) return;

    setError("");
    setNotice("");
    await loadCustomerData(customerId);
    setNotice("Your transactions have been refreshed.");
  }

  function handleLogin(event) {
    event.preventDefault();
    setLoginError("");

    if (!loginEmail.trim() || !loginPassword.trim()) {
      setLoginError("Please enter your email and password.");
      return;
    }

    const customer = customers.find(
      (item) =>
        item.email?.toLowerCase() === loginEmail.trim().toLowerCase()
    );

    if (!customer) {
      setLoginError("No demo account found with that email address.");
      return;
    }

    setCustomerId(String(customer.id));
    setIsLoggedIn(true);
    setLoginPassword("");
    setActivePage("Overview");
    setError("");
  }

  function handleLogout() {
    setIsLoggedIn(false);
    setLoginEmail("");
    setLoginPassword("");
    setLoginError("");
    setAmount("");
    setAmountError("");
    setNotice("");
    setError("");
    setActivePage("Overview");
  }

  async function handleSend(event) {
    event.preventDefault();
    setError("");
    setNotice("");

    const validationMessage = validateAmount(amount);

    if (validationMessage) {
      setAmountError(validationMessage);
      return;
    }

    setAmountError("");

    if (!customerId || !recipientId) {
      setError("Please select a customer and recipient.");
      return;
    }

    try {
      setSending(true);

      const result = await apiRequest("/transfers", {
        method: "POST",
        body: JSON.stringify({
          customerId: Number(customerId),
          recipientId: Number(recipientId),
          amount: Number(amount).toFixed(2),
        }),
      });

      await loadCustomerData(customerId);

      setSuccessTransfer({
        id: result.id,
        amount: Number(amount).toFixed(2),
        fee: fee.toFixed(2),
        total: total.toFixed(2),
      });

      setAmount("");
      setAmountError("");
      setNotice(`Transfer #${result.id} created successfully.`);
      setActivePage("Transactions");
    } catch (err) {
      setError(err.message || "Unable to create transfer. Please try again.");
    } finally {
      setSending(false);
    }
  }

  async function handleCancel() {
  if (!transferToCancel) return;

  const transferId = transferToCancel;

  setError("");
  setNotice("");

  try {
    setCancellingId(transferId);

    await apiRequest(`/transfers/${transferId}/cancel`, {
      method: "PATCH",
    });

    await loadCustomerData(customerId);
    setNotice(`Transfer #${transferId} has been cancelled.`);
    setTransferToCancel(null);
  } catch (err) {
    setError(err.message || "Unable to cancel this transfer.");
  } finally {
    setCancellingId(null);
  }
}

  function handleAmountChange(value) {
    setAmount(value);
    setAmountError(value ? validateAmount(value) : "");
  }

  const navigation = [
    { label: "Overview", icon: LayoutDashboard },
    { label: "Send Money", icon: Send },
    { label: "Transactions", icon: ArrowLeftRight },
  ];

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-brand">W<span>·</span></div>
        <LoaderCircle className="spin" size={30} />
        <p>Connecting to Wiremit...</p>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <LoginScreen
        customers={customers}
        email={loginEmail}
        setEmail={setLoginEmail}
        password={loginPassword}
        setPassword={setLoginPassword}
        showPassword={showPassword}
        setShowPassword={setShowPassword}
        error={loginError}
        onLogin={handleLogin}
        apiError={error}
      />
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileMenuOpen ? "sidebar-open" : ""}`}>
        <div className="brand">
          <div className="brand-mark">W</div>
          <span>wiremit<span className="brand-dot">.</span></span>

          <button
            className="mobile-close"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-label">MENU</div>

        <nav className="navigation">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${activePage === label ? "active" : ""}`}
              onClick={() => {
                setActivePage(label);
                setMobileMenuOpen(false);
              }}
            >
              <Icon size={19} />
              <span>{label}</span>

              {label === "Transactions" && pendingCount > 0 && (
                <span className="nav-count">{pendingCount}</span>
              )}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="security-card">
            <div className="security-icon">
              <ShieldCheck size={19} />
            </div>
            <strong>Secure transfers</strong>
            <p>
              Your demo transactions are processed through the Wiremit API.
            </p>
          </div>

          <div className="sidebar-footer">
            <div className="avatar">
              {selectedCustomer?.first_name?.[0] || "W"}
            </div>

            <div className="profile-info">
              <strong>
                {selectedCustomer
                  ? `${selectedCustomer.first_name} ${selectedCustomer.last_name}`
                  : "Demo customer"}
              </strong>
              <span>Demo account</span>
            </div>

            <button
              className="logout-button"
              title="Sign out"
              onClick={handleLogout}
              aria-label="Sign out"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      {mobileMenuOpen && (
        <button
          className="mobile-overlay"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
        />
      )}

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={22} />
            </button>

            <div>
              <div className="breadcrumb">Workspace / {activePage}</div>
              <h1>{activePage}</h1>
            </div>
          </div>

          <div className="topbar-actions">
            <div className="customer-select-wrap">
              <Users size={17} />

              <select
                value={customerId}
                onChange={(event) => setCustomerId(event.target.value)}
                aria-label="Select demo customer"
              >
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.first_name} {customer.last_name}
                  </option>
                ))}
              </select>

              <ChevronDown size={15} />
            </div>

            <button
              className="icon-button"
              onClick={refreshData}
              title="Refresh transactions"
              aria-label="Refresh transactions"
            >
              <RefreshCw size={18} />
            </button>

            <button
              className="icon-button notification-button"
              title="Notifications"
              aria-label="Notifications"
              onClick={() =>
                setNotice(
                  pendingCount
                    ? `You have ${pendingCount} pending transfer(s).`
                    : "You have no new notifications."
                )
              }
            >
              <Bell size={18} />
              {pendingCount > 0 && <span />}
            </button>
          </div>
        </header>

        <div className="page-content">
          {error && (
            <div className="alert alert-error">
              <X size={18} />
              <span>{error}</span>
              <button
                onClick={() => setError("")}
                aria-label="Dismiss error"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {notice && (
            <div className="alert alert-success">
              <CheckCircle2 size={18} />
              <span>{notice}</span>
              <button
                onClick={() => setNotice("")}
                aria-label="Dismiss message"
              >
                <X size={16} />
              </button>
            </div>
          )}

          {activePage === "Overview" && (
            <>
              <section className="welcome-row">
                <div>
                  <p className="eyebrow">YOUR MONEY, MADE SIMPLE</p>
                  <h2>
                    Welcome back, {selectedCustomer?.first_name || "there"}.
                  </h2>
                  <p className="welcome-subtitle">
                    Here's what's happening with your transfers.
                  </p>
                </div>

                <button
                  className="primary-button"
                  onClick={() => setActivePage("Send Money")}
                >
                  <Plus size={18} />
                  Send money
                </button>
              </section>

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total paid transfers</span>
                    <div className="stat-icon purple">
                      <Wallet size={19} />
                    </div>
                  </div>
                  <h3>{money(totalSent)}</h3>
                  <p><ArrowUpRight size={15} /> Successfully paid</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Total transfers</span>
                    <div className="stat-icon blue">
                      <ArrowLeftRight size={19} />
                    </div>
                  </div>
                  <h3>{transfers.length}</h3>
                  <p>All transaction records</p>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    <span>Pending transfers</span>
                    <div className="stat-icon orange">
                      <Clock3 size={19} />
                    </div>
                  </div>
                  <h3>{pendingCount}</h3>
                  <p>Awaiting processing</p>
                </div>
              </section>

              <section className="content-grid">
                <div className="panel transactions-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Recent transactions</h3>
                      <p>Your latest money transfers</p>
                    </div>

                    <button
                      className="text-button"
                      onClick={() => setActivePage("Transactions")}
                    >
                      View all <ArrowUpRight size={15} />
                    </button>
                  </div>

                  <TransferTable
                    transfers={transfers.slice(0, 5)}
                    recipients={recipients}
                    onCancel={setTransferToCancel}
                    cancellingId={cancellingId}
                  />
                </div>

                <div className="panel quick-panel">
                  <div className="panel-heading">
                    <div>
                      <h3>Quick transfer</h3>
                      <p>Send money in a few steps</p>
                    </div>
                    <div className="quick-icon"><Send size={19} /></div>
                  </div>

                  <form onSubmit={handleSend} className="transfer-form">
                    <label>Recipient</label>
                    <select
                      value={recipientId}
                      onChange={(event) => setRecipientId(event.target.value)}
                      required
                    >
                      {recipients.length === 0 && (
                        <option value="">No recipients available</option>
                      )}

                      {recipients.map((recipient) => (
                        <option key={recipient.id} value={recipient.id}>
                          {recipient.first_name} {recipient.last_name} · {recipient.phone}
                        </option>
                      ))}
                    </select>

                    <label>Amount (USD)</label>
                    <div className={`amount-input ${amountError ? "has-error" : ""}`}>
                      <span>$</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        placeholder="0.00"
                        value={amount}
                        aria-invalid={Boolean(amountError)}
                        onChange={(event) => handleAmountChange(event.target.value)}
                      />
                    </div>

                    {amountError && (
                      <p className="amount-error">{amountError}</p>
                    )}

                    <div className="fee-breakdown">
                      <div>
                        <span>Transfer fee (3%, min. $2)</span>
                        <strong>{money(fee)}</strong>
                      </div>
                      <div className="fee-total">
                        <span>Total</span>
                        <strong>{money(total)}</strong>
                      </div>
                    </div>

                    <button
                      className="primary-button full-button"
                      type="submit"
                      disabled={sending || recipients.length === 0}
                    >
                      {sending ? (
                        <LoaderCircle className="spin" size={18} />
                      ) : (
                        <Send size={17} />
                      )}
                      {sending ? "Processing..." : "Continue transfer"}
                    </button>
                  </form>

                  <div className="form-note">
                    <ShieldCheck size={15} />
                    Demo transfer · USD 10–1,000
                  </div>
                </div>
              </section>
            </>
          )}

          {activePage === "Send Money" && (
            <section className="send-page">
              <div className="send-intro">
                <div className="send-icon-large">
                  <ArrowUpRight size={24} />
                </div>
                <h2>Send money</h2>
                <p>Make a transfer to one of your registered recipients.</p>
              </div>

              <div className="panel send-panel">
                <form onSubmit={handleSend} className="transfer-form">
                  <label>Sending from</label>

                  <div className="customer-display">
                    <div className="avatar">
                      {selectedCustomer?.first_name?.[0] || "W"}
                    </div>
                    <div>
                      <strong>
                        {selectedCustomer?.first_name} {selectedCustomer?.last_name}
                      </strong>
                      <span>{selectedCustomer?.email}</span>
                    </div>
                  </div>

                  <label>Choose recipient</label>
                  <select
                    value={recipientId}
                    onChange={(event) => setRecipientId(event.target.value)}
                    required
                  >
                    {recipients.length === 0 && (
                      <option value="">No recipients available</option>
                    )}

                    {recipients.map((recipient) => (
                      <option key={recipient.id} value={recipient.id}>
                        {recipient.first_name} {recipient.last_name} · {recipient.phone}
                      </option>
                    ))}
                  </select>

                  {recipients.length > 0 && (
                    <div className="recipient-detail">
                      <Users size={16} />
                      {recipients.find((r) => String(r.id) === recipientId)?.phone}
                    </div>
                  )}

                  <label>Amount to send</label>

                  <div className={`amount-input large-amount ${amountError ? "has-error" : ""}`}>
                    <span>$</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="0.00"
                      value={amount}
                      aria-invalid={Boolean(amountError)}
                      onChange={(event) => handleAmountChange(event.target.value)}
                    />
                    <small>USD</small>
                  </div>

                  {amountError ? (
                    <p className="amount-error">{amountError}</p>
                  ) : (
                    <p className="input-hint">
                      Minimum $10.00 · Maximum $1,000.00
                    </p>
                  )}

                  <div className="fee-breakdown send-fees">
                    <div>
                      <span>Transfer amount</span>
                      <strong>{money(numericAmount)}</strong>
                    </div>
                    <div>
                      <span>Transfer fee (3%, min. $2)</span>
                      <strong>{money(fee)}</strong>
                    </div>
                    <div className="fee-total">
                      <span>Total to pay</span>
                      <strong>{money(total)}</strong>
                    </div>
                  </div>

                  <button
                    className="primary-button full-button"
                    type="submit"
                    disabled={sending || recipients.length === 0}
                  >
                    {sending ? (
                      <LoaderCircle className="spin" size={18} />
                    ) : (
                      <Send size={17} />
                    )}
                    {sending ? "Creating transfer..." : "Create transfer"}
                  </button>
                </form>

                <p className="demo-disclaimer">
                  <ShieldCheck size={15} />
                  This is a demonstration interface. No real money is moved.
                </p>
              </div>
            </section>
          )}

          {activePage === "Transactions" && (
            <section className="panel all-transactions">
              <div className="panel-heading transactions-heading">
                <div>
                  <h3>Transaction history</h3>
                  <p>Review and manage your transfers</p>
                </div>

                <div className="filter-wrap">
                  <label htmlFor="status-filter">Status</label>
                  <select
                    id="status-filter"
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(event.target.value)}
                  >
                    <option value="ALL">All transactions</option>
                    <option value="PENDING">Pending</option>
                    <option value="PAID">Paid</option>
                    <option value="FAILED">Failed</option>
                    <option value="CANCELLED">Cancelled</option>
                  </select>
                </div>
              </div>

              <TransferTable
                transfers={filteredTransfers}
                recipients={recipients}
                onCancel={setTransferToCancel}
                cancellingId={cancellingId}
                showDate
              />

              {filteredTransfers.length === 0 && (
                <div className="empty-state">
                  <div><CreditCard size={25} /></div>
                  <h3>No transactions found</h3>
                  <p>There are no transfers matching this filter.</p>
                </div>
              )}
            </section>
          )}

          <footer className="page-footer">
            <span>© 2026 Wiremit · Customer demo</span>
            <span><ShieldCheck size={14} /> Connected to Wiremit API</span>
          </footer>
        </div>
      </main>

      {transferToCancel !== null && (
        <div
          className="confirmation-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !cancellingId) {
              setTransferToCancel(null);
            }
          }}
        >
          <section
            className="confirmation-modal"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="cancel-title"
          >
            <button
              className="confirmation-close"
              onClick={() => setTransferToCancel(null)}
              disabled={Boolean(cancellingId)}
              aria-label="Close popup"
            >
              <X size={20} />
            </button>

            <div className="confirmation-icon">
              <ShieldCheck size={28} />
            </div>

            <h2 id="cancel-title">Cancel this transfer?</h2>

            <p>
              Are you sure you want to cancel transfer
              <strong> #{transferToCancel}</strong>?
              This action cannot be undone.
            </p>

            <div className="confirmation-actions">
              <button
                className="keep-transfer-button"
                onClick={() => setTransferToCancel(null)}
                disabled={Boolean(cancellingId)}
              >
                Keep Transfer
              </button>

              <button
                className="confirm-cancel-button"
                onClick={handleCancel}
                disabled={cancellingId === transferToCancel}
              >
                {cancellingId === transferToCancel
                  ? "Cancelling..."
                  : "Yes, Cancel Transfer"}
              </button>
            </div>
          </section>
        </div>
      )}

            {successTransfer && (
        <div className="confirmation-overlay">
          <section
            className="success-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="success-title"
          >
            <button
              className="confirmation-close"
              onClick={() => setSuccessTransfer(null)}
              aria-label="Close popup"
            >
              <X size={20} />
            </button>

            <div className="success-icon">
              <CheckCircle2 size={34} />
            </div>

            <h2 id="success-title">Transfer successful!</h2>

            <p className="success-description">
              Your transfer has been created successfully.
            </p>

            <div className="success-details">
              <div>
                <span>Transfer reference</span>
                <strong>#{successTransfer.id}</strong>
              </div>

              <div>
                <span>Transfer amount</span>
                <strong>{money(successTransfer.amount)}</strong>
              </div>

              <div>
                <span>Transfer fee</span>
                <strong>{money(successTransfer.fee)}</strong>
              </div>

              <div className="success-total">
                <span>Total amount</span>
                <strong>{money(successTransfer.total)}</strong>
              </div>
            </div>

            <button
              className="success-done-button"
              onClick={() => setSuccessTransfer(null)}
            >
              Done
            </button>
          </section>
        </div>
      )}

    </div>
  );
}

function LoginScreen({
  customers,
  email,
  setEmail,
  password,
  setPassword,
  showPassword,
  setShowPassword,
  error,
  onLogin,
  apiError,
}) {
  return (
    <div className="login-screen">
      <section className="login-visual">
        <div className="login-brand">
          <div className="brand-mark">W</div>
          <span>wiremit<span className="brand-dot">.</span></span>
        </div>

        <div className="login-visual-content">
          <span className="login-kicker">SIMPLE. SECURE. SEAMLESS.</span>
          <h1>Money moves better when it's simple.</h1>
          <p>
            A smarter way to manage your transfers, keep track of payments
            and stay connected.
          </p>

          <div className="login-feature">
            <div><ArrowLeftRight size={20} /></div>
            <span>
              <strong>Easy transfers</strong>
              Send money to your registered recipients.
            </span>
          </div>

          <div className="login-feature">
            <div><ShieldCheck size={20} /></div>
            <span>
              <strong>Clear transaction history</strong>
              Keep track of your transfer activity.
            </span>
          </div>
        </div>

        <div className="login-visual-footer">
          © 2026 Wiremit · Customer demo
        </div>
      </section>

      <section className="login-form-side">
        <div className="login-form-container">
          <div className="login-mobile-brand">
            <div className="brand-mark">W</div>
            <span>wiremit<span className="brand-dot">.</span></span>
          </div>

          <div className="login-heading">
            <span>WELCOME BACK</span>
            <h2>Sign in to Wiremit</h2>
            <p>Enter your demo account details to continue.</p>
          </div>

          {apiError && (
            <div className="login-alert">
              <X size={17} />
              <span>{apiError}</span>
            </div>
          )}

          <form className="login-form" onSubmit={onLogin}>
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />

            <label htmlFor="login-password">Password</label>
            <div className="password-field">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter any password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((current) => !current)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>

            {error && (
              <div className="login-error">
                <X size={16} />
                {error}
              </div>
            )}

            <button className="primary-button login-submit" type="submit">
              Sign in <ArrowUpRight size={18} />
            </button>
          </form>

          <div className="demo-account-note">
            <div className="demo-note-icon"><ShieldCheck size={19} /></div>
            <div>
              <strong>Demo access</strong>
              <p>
                Use an email address from one of the demo customers and any
                password. The password is not authenticated by the backend.
              </p>
            </div>
          </div>

          {customers.length === 0 && (
            <p className="no-customers-note">
              No demo customers were found. Check that the API is running.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}

function TransferTable({
  transfers,
  recipients,
  onCancel,
  cancellingId,
  showDate = false,
}) {
  if (transfers.length === 0) {
    return (
      <div className="empty-state compact-empty">
        <div><ArrowLeftRight size={23} /></div>
        <h3>No transfers yet</h3>
        <p>Your transactions will appear here.</p>
      </div>
    );
  }

  return (
    <div className="table-scroll">
      <table className="transfer-table">
        <thead>
          <tr>
            <th>Recipient</th>
            {showDate && <th>Date</th>}
            <th>Amount</th>
            <th>Fee</th>
            <th>Status</th>
            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {transfers.map((transfer) => {
            const recipient = recipients.find(
              (item) => item.id === transfer.recipientId
            );

            return (
              <tr key={transfer.id}>
                <td>
                  <div className="recipient-cell">
                    <div className="recipient-avatar">
                      {recipient?.first_name?.[0] || "R"}
                    </div>
                    <div>
                      <strong>
                        {recipient
                          ? `${recipient.first_name} ${recipient.last_name}`
                          : `Recipient #${transfer.recipientId}`}
                      </strong>
                      <span>Transfer #{transfer.id}</span>
                    </div>
                  </div>
                </td>

                {showDate && (
                  <td className="date-cell">
                    {dateLabel(transfer.created_at)}
                  </td>
                )}

                <td className="amount-cell">{money(transfer.amount)}</td>
                <td className="muted-cell">{money(transfer.fee)}</td>

                <td>
                  <span className={`status-pill status-${transfer.status?.toLowerCase()}`}>
                    <span /> {transfer.status}
                  </span>
                </td>

                <td>
                  {transfer.status === "PENDING" ? (
                    <button
                      className="cancel-button"
                      onClick={() => onCancel(transfer.id)}
                      disabled={cancellingId === transfer.id}
                    >
                      {cancellingId === transfer.id ? "Cancelling..." : "Cancel"}
                    </button>
                  ) : (
                    <span className="no-action">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default App;
