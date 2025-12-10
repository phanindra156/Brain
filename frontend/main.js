// frontend/main.js (replace your existing file with this)
document.addEventListener('DOMContentLoaded', () => {
  // show operator from sessionStorage if present
  const opRaw = sessionStorage.getItem('operator');
  if (opRaw) {
    const op = JSON.parse(opRaw);
    const info = document.getElementById('operatorInfo');
    if (info) info.textContent = `Operator: ${op.name || op.username}`;
  }

  const dateSpan = document.getElementById('todayDate');
  if (dateSpan) dateSpan.textContent = new Date().toLocaleDateString();

  // logout
  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      try {
        await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      } catch (err) { /* ignore */ }
      sessionStorage.removeItem('operator');
      window.location.href = 'login.html';
    });
  }

  // helper to safely parse JSON only when response has JSON body
  async function safeParseJson(response) {
    const ct = response.headers.get('content-type') || '';
    // If content-type is JSON, parse it; otherwise, return raw text
    if (ct.includes('application/json')) {
      // Some servers send "application/json" but empty body — guard against that
      const text = await response.text();
      if (!text) return null;
      try {
        return JSON.parse(text);
      } catch (err) {
        // invalid JSON
        throw new Error('Invalid JSON received from server');
      }
    } else {
      // Not JSON — return raw text (likely HTML)
      const text = await response.text();
      return { __raw: text };
    }
  }

  // --- Entry form ---
  const entryForm = document.getElementById('entryForm');
  if (entryForm) {
    entryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('vname').value.trim();
      const mobile = document.getElementById('vmobile').value.trim();
      const purpose = document.getElementById('vpurpose').value.trim();
      const msgEl = document.getElementById('entryMsg');

      msgEl.style.color = '';
      msgEl.textContent = 'Saving...';

      try {
        const res = await fetch('/api/visitors', {
          method: 'POST',
          credentials: 'include',          // <-- critical for cookies
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, mobile, purpose })
        });

        // If backend returned HTML (login page), show clear message
        const parsed = await safeParseJson(res);

        if (!res.ok) {
          // If parsed has __raw, it was HTML -> likely session expired
          if (parsed && parsed.__raw) {
            msgEl.style.color = '#b00020';
            msgEl.textContent = 'Authentication required. Please sign in again.';
            // optionally redirect to login
            setTimeout(()=> window.location.href = 'login.html', 1200);
            return;
          }
          // If parsed is an object, show msg or errors
          const serverMsg = parsed?.msg || (parsed?.errors && parsed.errors[0]?.msg) || 'Save failed';
          msgEl.style.color = '#b00020';
          msgEl.textContent = serverMsg;
          return;
        }

        // Success: parsed could be null (empty body) or an object
        msgEl.style.color = 'green';
        msgEl.textContent = 'Saved successfully';
        entryForm.reset();
        setTimeout(()=> msgEl.textContent = '', 1500);
      } catch (err) {
        msgEl.style.color = '#b00020';
        msgEl.textContent = err.message || 'Network error';
      }
    });
  }

  // --- Search by date ---
  const searchBtn = document.getElementById('searchBtn');
  if (searchBtn) {
    searchBtn.addEventListener('click', async () => {
      const dateInputRaw = document.getElementById('searchDate').value;
      const msgEl = document.getElementById('searchMsg');
      const results = document.getElementById('resultsList');
      results.innerHTML = '';
      msgEl.style.color = '';
      msgEl.textContent = '';

      if (!dateInputRaw) {
        msgEl.textContent = 'Select a date';
        return;
      }

      // Ensure date is formatted as YYYY-MM-DD (backend expects this)
      // If input already in YYYY-MM-DD (type=date), keep it. If user typed DD-MM-YYYY, convert.
      let dateKey = dateInputRaw;
      // If contains '/' or '-' and looks like DD-MM-YYYY, try converting
      // Heuristic: if first part length == 2 and year part length == 4
      const parts = dateInputRaw.split(/[-\/]/);
      if (parts.length === 3 && parts[0].length === 2 && parts[2].length === 4) {
        // assume DD-MM-YYYY -> convert to YYYY-MM-DD
        const [dd, mm, yyyy] = parts;
        dateKey = `${yyyy}-${mm.padStart(2,'0')}-${dd.padStart(2,'0')}`;
      }

      msgEl.textContent = 'Searching...';

      try {
        const res = await fetch(`/api/visitors?date=${encodeURIComponent(dateKey)}`, {
          credentials: 'include'
        });

        const parsed = await safeParseJson(res);

        if (!res.ok) {
          if (parsed && parsed.__raw) {
            // server returned HTML (likely login page)
            msgEl.style.color = '#b00020';
            msgEl.textContent = 'Authentication required. Please sign in.';
            setTimeout(()=> window.location.href = 'login.html', 1200);
            return;
          }
          const serverMsg = parsed?.msg || 'Search failed';
          msgEl.style.color = '#b00020';
          msgEl.textContent = serverMsg;
          return;
        }

        // If parsed is raw HTML, treat as auth redirect
        if (parsed && parsed.__raw) {
          msgEl.style.color = '#b00020';
          msgEl.textContent = 'Authentication required. Please sign in.';
          setTimeout(()=> window.location.href = 'login.html', 1200);
          return;
        }

        // If parsed is null or empty array => redirect to no-record
        if (!parsed || (Array.isArray(parsed) && parsed.length === 0)) {
          window.location.href = 'no-record.html';
          return;
        }

        // Otherwise parsed should be an array of visitors
        msgEl.textContent = '';
        parsed.forEach(v => {
          const li = document.createElement('li');
          const left = document.createElement('div');
          left.innerHTML = `<strong>${escapeHtml(v.name)}</strong><div class="small">${escapeHtml(v.purpose)} • ${escapeHtml(v.mobile)}</div>`;

          const right = document.createElement('div');
          const entry = v.entryTime ? new Date(v.entryTime).toLocaleTimeString() : '—';
          const exit = v.exitTime ? new Date(v.exitTime).toLocaleTimeString() : '—';
          right.innerHTML = `<div class="small">In: ${entry} Out: ${exit}</div>`;
          const btn = document.createElement('button');
          btn.textContent = 'Set Exit';
          btn.addEventListener('click', async () => {
            try {
              const r = await fetch(`/api/visitors/${v._id}/exit`, {
                method: 'PUT',
                credentials: 'include'
              });
              const up = await safeParseJson(r);
              if (!r.ok) {
                alert(up?.msg || 'Update failed');
                return;
              }
              // refresh results
              searchBtn.click();
            } catch (err) {
              alert(err.message || 'Network error');
            }
          });
          right.appendChild(btn);

          li.appendChild(left);
          li.appendChild(right);
          results.appendChild(li);
        });

      } catch (err) {
        msgEl.style.color = '#b00020';
        msgEl.textContent = err.message || 'Network error';
      }
    });
  }
});

// small helper to avoid injecting raw text
function escapeHtml(s = '') {
  return String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
