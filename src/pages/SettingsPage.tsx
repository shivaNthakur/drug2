export function SettingsPage() {
  return (
    <div className="cc-page">
      <h1 className="cc-page-title">Settings</h1>

      <section className="panel">
        <h2>Driver + supervisor on one laptop</h2>
        <ol className="cc-settings-list">
          <li>
            Keep <code>VITE_AUTH_SESSION_PER_TAB=true</code> in <code>.env.local</code> (default).
            Each browser <strong>tab</strong> keeps its own Firebase session.
          </li>
          <li>
            Tab A: sign in as <strong>supervisor</strong>. Tab B: sign in as <strong>driver</strong>{' '}
            (same browser is OK).
          </li>
          <li>
            If both tabs show the same user, use a second window in <strong>Incognito</strong> for
            the other role, or set <code>VITE_AUTH_SESSION_PER_TAB=false</code> only if you accept
            one shared login.
          </li>
        </ol>
      </section>

      <section className="panel mt-24">
        <h2>Phone GPS as “kit GPS”</h2>
        <ol className="cc-settings-list">
          <li>On the driver account, open <strong>GPS Track</strong>.</li>
          <li>
            Under <strong>Kit GPS — live handset link</strong>, choose <strong>Device GPS</strong>{' '}
            and allow location when the browser asks.
          </li>
          <li>
            Tap <strong>Push location to Firebase</strong> whenever you want to refresh (or leave
            watch running — coordinates update as you move).
          </li>
          <li>
            The same <code>gps</code> fields on the kit document are what a GNSS module would
            write — supervisors see <strong>Kit online / map position</strong> as live kit telemetry.
          </li>
        </ol>
      </section>
    </div>
  )
}
