const formatDateTime = (value) => {
  if (!value) return "Not run yet";
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const TYPE_LABELS = {
  initial: "Initial Bulk (100)",
  weekly: "Weekly Customers + Entries",
  three_day: "3-Day Entries (10-20)",
};

const AutomationView = ({ status, isReadOnly = false, runningMode, onTrigger }) => {
  if (!status) {
    return (
      <div className="empty-state-container">
        <p className="empty-state-text">Loading scheduler status...</p>
      </div>
    );
  }

  return (
    <>
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <h3 className="stat-card-title">3-Day Entry Cadence</h3>
            <span className="badge badge-info">Every 3 Days</span>
          </div>
          <div className="stat-value" style={{ fontSize: "1.35rem" }}>
            10 – 20 Entries
          </div>
          <p className="stat-description">
            Next run: {formatDateTime(status.nextThreeDayRunAt)}
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <h3 className="stat-card-title">Weekly Customer + Entry Sync</h3>
            <span className="badge badge-neutral">Every 7 Days</span>
          </div>
          <div className="stat-value" style={{ fontSize: "1.35rem" }}>
            3–5 Customers + Orders
          </div>
          <p className="stat-description">
            Next run: {formatDateTime(status.nextWeeklyRunAt)}
          </p>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <h3 className="stat-card-title">Total Customers</h3>
            <span className="badge badge-success">Active</span>
          </div>
          <div className="stat-value">{status.totals?.customers ?? 0}</div>
          <p className="stat-description">Customer accounts in MongoDB</p>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <h3 className="stat-card-title">Total Orders</h3>
            <span className="badge badge-warning">Tracked</span>
          </div>
          <div className="stat-value gold-text">{status.totals?.orders ?? 0}</div>
          <p className="stat-description">Across {status.totals?.products ?? 0} catalog products</p>
        </div>
      </div>

      <div className="panel-card" style={{ gap: "1rem" }}>
        <div className="panel-header" style={{ marginBottom: 0 }}>
          <div>
            <h3 className="panel-title">Scheduled Data Injection Controls</h3>
            <p className="panel-subtitle">
              Automatic checks run hourly while the backend is online; trigger a batch manually anytime.
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.65rem", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={isReadOnly || Boolean(runningMode)}
              title={isReadOnly ? "Read-only in Demo Admin mode" : undefined}
              onClick={() => onTrigger("three_day")}
            >
              {runningMode === "three_day" ? "Running..." : "Run 3-Day Batch (10-20)"}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={isReadOnly || Boolean(runningMode)}
              title={isReadOnly ? "Read-only in Demo Admin mode" : undefined}
              onClick={() => onTrigger("weekly")}
            >
              {runningMode === "weekly" ? "Running..." : "Run Weekly Sync"}
            </button>
          </div>
        </div>
      </div>

      <div className="panel-card">
        <div className="panel-header">
          <div>
            <h3 className="panel-title">Injection History</h3>
            <p className="panel-subtitle">Most recent automated and manual data batches</p>
          </div>
        </div>

        {!status.history || status.history.length === 0 ? (
          <div className="empty-state-container">
            <p className="empty-state-text">No injection history recorded yet.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Batch Type</th>
                  <th>Customers Added</th>
                  <th>Orders Added</th>
                  <th>Notes</th>
                  <th>Executed At</th>
                </tr>
              </thead>
              <tbody>
                {status.history.map((item, idx) => (
                  <tr key={`${item.executedAt}-${idx}`}>
                    <td>
                      <span className="badge badge-neutral">
                        {TYPE_LABELS[item.type] || item.type}
                      </span>
                    </td>
                    <td>{item.customersAdded}</td>
                    <td>{item.ordersAdded}</td>
                    <td>{item.note}</td>
                    <td style={{ color: "var(--text-secondary)" }}>
                      {formatDateTime(item.executedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
};

export default AutomationView;
