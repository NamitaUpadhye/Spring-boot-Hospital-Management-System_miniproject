/* MediPulse HMS - Vanilla JS frontend (fetch API) */
(() => {
    'use strict';

    // When index.html is opened directly from disk (file://), talk to the Spring Boot server explicitly.
    const API_BASE = window.location.protocol === 'file:' ? 'http://localhost:8080' : '';
    const API = API_BASE + '/api/v1/patients';
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

    const state = {
        all: [],        // every patient (for stats + datalist)
        visible: [],    // result of current view / report
        mode: 'all',
        search: ''
    };

    const patientModal = new bootstrap.Modal('#patientModal');
    const deleteModal = new bootstrap.Modal('#deleteModal');
    const form = $('#patientForm');
    let deleteId = null;

    // ---------- helpers ----------
    function esc(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    }

    function fmtDate(iso) {
        if (!iso) return '';
        const [y, m, d] = iso.split('-').map(Number);
        return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    }

    function todayISO() {
        const t = new Date();
        return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    }

    const AVATAR_COLORS = ['#14b8a6', '#3b82f6', '#8b5cf6', '#f97316', '#ec4899', '#22c55e', '#eab308'];
    function avatarColor(name) {
        let h = 0;
        for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
        return AVATAR_COLORS[h % AVATAR_COLORS.length];
    }
    function initials(name) {
        return name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
    }

    function toast(message, type = 'success') {
        const icons = { success: 'check-circle-fill text-success', danger: 'x-octagon-fill text-danger', info: 'info-circle-fill text-info' };
        const el = document.createElement('div');
        el.className = 'toast align-items-center border-0';
        el.setAttribute('role', 'alert');
        el.innerHTML = `<div class="d-flex"><div class="toast-body"><i class="bi bi-${icons[type] || icons.info} me-2"></i>${esc(message)}</div>
            <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button></div>`;
        $('#toastBox').appendChild(el);
        const t = new bootstrap.Toast(el, { delay: 3500 });
        el.addEventListener('hidden.bs.toast', () => el.remove());
        t.show();
    }

    async function api(path = '', options = {}) {
        let res;
        const method = (options.method || 'GET').toUpperCase();
        const t0 = performance.now();
        try {
            res = await fetch(API + path, {
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                ...options
            });
        } catch (networkError) {
            logRequest(method, path, 0, t0);
            const err = new Error('Cannot connect to the server. Start the Spring Boot application (http://localhost:8080) and try again.');
            err.status = 0;
            throw err;
        }
        logRequest(method, path, res.status, t0);
        if (res.status === 204) return null;
        let data = null;
        try { data = await res.json(); } catch (e) { /* no body */ }
        if (!res.ok) {
            const err = new Error((data && data.message) || `Request failed (${res.status})`);
            err.status = res.status;
            err.data = data;
            throw err;
        }
        return data;
    }

    // ---------- API activity log ----------
    const STATUS_TEXT = { 200: 'OK', 201: 'Created', 204: 'No Content', 400: 'Bad Request', 404: 'Not Found', 500: 'Server Error' };

    function logRequest(method, path, status, t0) {
        const box = $('#apiLog');
        if (!box) return;
        const ms = Math.round(performance.now() - t0);
        const ok = status >= 200 && status < 300;
        let shown = API_BASE + '/api/v1/patients' + path;
        try { shown = decodeURI(shown); } catch (e) { /* keep encoded */ }
        const time = new Date().toLocaleTimeString('en-IN', { hour12: false });
        const label = status === 0 ? 'No response' : `${status} ${STATUS_TEXT[status] || ''}`.trim();
        const row = document.createElement('div');
        row.className = 'log-row';
        row.innerHTML = `<span class="log-time">${time}</span>
            <span class="m m-${method}">${method}</span>
            <code class="log-url">${esc(shown)}</code>
            <span class="st ${ok ? 'st-ok' : 'st-err'}">${esc(label)}</span>
            <span class="log-ms">${ms} ms</span>`;
        const empty = box.querySelector('.log-empty');
        if (empty) empty.remove();
        box.prepend(row);
        while (box.children.length > 40) box.lastChild.remove();
    }

    function resetLog() {
        $('#apiLog').innerHTML = '<div class="log-empty">No requests yet. Actions on this page will appear here.</div>';
    }

    // ---------- animated numbers ----------
    function countUp(el, target, decimals = 0) {
        const from = parseFloat(el.dataset.v || '0');
        const start = performance.now();
        const dur = 900;
        el.dataset.v = target;
        function frame(now) {
            const p = Math.min((now - start) / dur, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = (from + (target - from) * eased).toFixed(decimals);
            if (p < 1) requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }

    function renderStats() {
        const list = state.all;
        const doctors = new Set(list.map(p => p.assignedDoctor.toLowerCase()));
        const avg = list.length ? list.reduce((s, p) => s + p.age, 0) / list.length : 0;
        const ym = todayISO().slice(0, 7);
        const month = list.filter(p => (p.admissionDate || '').startsWith(ym)).length;
        countUp($('#statTotal'), list.length);
        countUp($('#statDoctors'), doctors.size);
        countUp($('#statAvgAge'), avg, 1);
        countUp($('#statMonth'), month);
    }

    function renderDoctorList() {
        const names = [...new Set(state.all.map(p => p.assignedDoctor))].sort();
        $('#doctorList').innerHTML = names.map(n => `<option value="${esc(n)}"></option>`).join('');
    }

    // ---------- table ----------
    function renderTable() {
        const q = state.search.trim().toLowerCase();
        const rows = state.visible.filter(p =>
            !q || [p.patientName, p.ailment, p.assignedDoctor].some(v => v.toLowerCase().includes(q)));

        $('#patientTableBody').innerHTML = rows.map((p, i) => `
            <tr style="--i:${Math.min(i, 14)}">
                <td class="text-secondary">#${p.patientId}</td>
                <td><div class="d-flex align-items-center">
                    <span class="avatar" style="background:${avatarColor(p.patientName)}">${esc(initials(p.patientName))}</span>
                    <span class="fw-semibold">${esc(p.patientName)}</span></div></td>
                <td>${p.age}</td>
                <td><span class="badge badge-gender g-${esc(p.gender)}">${esc(p.gender)}</span></td>
                <td class="text-nowrap">${fmtDate(p.admissionDate)}</td>
                <td><span class="ailment-chip">${esc(p.ailment)}</span></td>
                <td class="text-nowrap">${esc(p.assignedDoctor)}</td>
                <td class="text-end text-nowrap">
                    <button class="btn-icon edit me-1" data-action="edit" data-id="${p.patientId}" title="Edit"><i class="bi bi-pencil-fill"></i></button>
                    <button class="btn-icon del" data-action="delete" data-id="${p.patientId}" title="Delete"><i class="bi bi-trash3-fill"></i></button>
                </td>
            </tr>`).join('');

        $('#emptyState').classList.toggle('d-none', rows.length > 0);
        $('#resultInfo').textContent = `Showing ${rows.length} of ${state.all.length} patients`;
    }

    // ---------- workload chart ----------
    async function loadWorkload() {
        try {
            const data = await api('/reports/doctor-counts');
            const max = Math.max(1, ...data.map(d => d.count));
            $('#workload').innerHTML = data.length ? data.map(d => `
                <div class="bar-row" data-doctor="${esc(d.doctor)}" title="Show ${esc(d.doctor)}'s patients">
                    <div class="bar-head"><span>${esc(d.doctor)}</span><span class="fw-bold">${d.count}</span></div>
                    <div class="bar-track"><div class="bar-fill" data-w="${(d.count / max) * 100}"></div></div>
                </div>`).join('') : '<p class="text-secondary small">No data yet.</p>';
            requestAnimationFrame(() => requestAnimationFrame(() =>
                $$('.bar-fill', $('#workload')).forEach(b => b.style.width = b.dataset.w + '%')));
        } catch (e) {
            $('#workload').innerHTML = '<p class="text-danger small">Could not load workload.</p>';
        }
    }

    // ---------- loading data / reports ----------
    async function loadVisible() {
        const mode = state.mode;
        let path = '';
        if (mode === 'admissions') {
            const s = $('#repStart').value, e = $('#repEnd').value;
            if (!s || !e) { toast('Select both From and To dates.', 'danger'); return false; }
            path = `/reports/admissions?start=${encodeURIComponent(s)}&end=${encodeURIComponent(e)}`;
        } else if (mode === 'ailment') {
            const v = $('#repAilment').value.trim();
            if (!v) { toast('Enter an ailment keyword.', 'danger'); return false; }
            path = `/reports/ailment?ailment=${encodeURIComponent(v)}`;
        } else if (mode === 'doctor') {
            const v = $('#repDoctor').value.trim();
            if (!v) { toast('Enter or choose a doctor.', 'danger'); return false; }
            path = `/reports/doctor?doctor=${encodeURIComponent(v)}`;
        }
        state.visible = await api(path);
        return true;
    }

    async function refresh(showToastOnReport = false) {
        try {
            state.all = await api('');
            if (state.mode === 'all') state.visible = state.all;
            else if (!(await loadVisible())) return;
            renderStats();
            renderDoctorList();
            renderTable();
            loadWorkload();
            if (showToastOnReport && state.mode !== 'all') toast(`Report ready: ${state.visible.length} patient(s) found.`, 'info');
        } catch (err) {
            toast(err.message, 'danger');
        }
    }

    function setMode(mode) {
        state.mode = mode;
        $$('#reportTabs .nav-link').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
        $$('.report-field').forEach(f => f.classList.toggle('show', f.dataset.for === mode));
        $('#reportActions').classList.toggle('d-none', mode === 'all');
        if (mode === 'all') refresh();
    }

    // ---------- form ----------
    function syncValidity() {
        ['patientName', 'ailment', 'assignedDoctor'].forEach(id => {
            const el = $('#' + id);
            el.setCustomValidity(el.value.trim() ? '' : 'required');
        });
        const age = $('#age');
        const n = Number(age.value);
        age.setCustomValidity(age.value !== '' && Number.isInteger(n) && n >= 0 && n <= 120 ? '' : 'invalid');
    }

    function openForm(patient) {
        form.reset();
        form.classList.remove('was-validated');
        $('#formError').classList.add('d-none');
        $('#admissionDate').max = '';
        if (patient) {
            $('#modalTitle').innerHTML = '<i class="bi bi-pencil-square me-2"></i>Edit Patient';
            $('#patientId').value = patient.patientId;
            $('#patientName').value = patient.patientName;
            $('#age').value = patient.age;
            $('#gender').value = patient.gender;
            $('#admissionDate').value = patient.admissionDate;
            $('#ailment').value = patient.ailment;
            $('#assignedDoctor').value = patient.assignedDoctor;
        } else {
            $('#modalTitle').innerHTML = '<i class="bi bi-person-plus-fill me-2"></i>Admit Patient';
            $('#patientId').value = '';
            $('#admissionDate').value = todayISO();
        }
        syncValidity();
        patientModal.show();
    }

    function showFormError(err) {
        const box = $('#formError');
        const fe = err.data && err.data.fieldErrors;
        box.innerHTML = fe
            ? '<strong>Please fix:</strong><ul class="mb-0">' + Object.values(fe).map(m => `<li>${esc(m)}</li>`).join('') + '</ul>'
            : esc(err.message);
        box.classList.remove('d-none');
    }

    form.addEventListener('input', syncValidity);
    form.addEventListener('change', syncValidity);

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        syncValidity();
        if (!form.checkValidity()) {
            form.classList.add('was-validated');
            return;
        }
        const id = $('#patientId').value;
        const payload = {
            patientName: $('#patientName').value.trim(),
            age: Number($('#age').value),
            gender: $('#gender').value,
            admissionDate: $('#admissionDate').value,
            ailment: $('#ailment').value.trim(),
            assignedDoctor: $('#assignedDoctor').value.trim()
        };
        const btn = $('#btnSave');
        btn.disabled = true;
        try {
            await api(id ? '/' + id : '', { method: id ? 'PUT' : 'POST', body: JSON.stringify(payload) });
            patientModal.hide();
            toast(id ? 'Patient updated successfully (PUT 200 OK).' : 'Patient admitted successfully (POST 201 Created).');
            await refresh();
        } catch (err) {
            showFormError(err);
        } finally {
            btn.disabled = false;
        }
    });

    // ---------- events ----------
    $('#btnAdd').addEventListener('click', () => openForm(null));

    $('#patientTableBody').addEventListener('click', async (e) => {
        const btn = e.target.closest('button[data-action]');
        if (!btn) return;
        const id = btn.dataset.id;
        if (btn.dataset.action === 'edit') {
            try { openForm(await api('/' + id)); } catch (err) { toast(err.message, 'danger'); }
        } else {
            const p = state.all.find(x => String(x.patientId) === id);
            deleteId = id;
            $('#deleteText').textContent = p ? `Remove ${p.patientName} (#${id}) from the records? This cannot be undone.` : 'This action cannot be undone.';
            deleteModal.show();
        }
    });

    $('#btnConfirmDelete').addEventListener('click', async () => {
        if (!deleteId) return;
        try {
            await api('/' + deleteId, { method: 'DELETE' });
            deleteModal.hide();
            toast('Patient deleted (DELETE 204 No Content).');
            await refresh();
        } catch (err) {
            deleteModal.hide();
            toast(err.message, 'danger');
            await refresh();
        } finally {
            deleteId = null;
        }
    });

    $('#reportTabs').addEventListener('click', (e) => {
        const b = e.target.closest('.nav-link');
        if (b) setMode(b.dataset.mode);
    });

    $('#btnRun').addEventListener('click', () => refresh(true));
    $('#reportInputs').addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); refresh(true); }
    });

    $('#searchBox').addEventListener('input', (e) => {
        state.search = e.target.value;
        renderTable();
    });

    $('#workload').addEventListener('click', (e) => {
        const row = e.target.closest('.bar-row');
        if (!row) return;
        $('#repDoctor').value = row.dataset.doctor;
        setMode('doctor');
        refresh(true);
    });

    // default report dates: last 30 days
    (function defaultDates() {
        const end = new Date();
        const start = new Date();
        start.setDate(end.getDate() - 30);
        const f = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        $('#repStart').value = f(start);
        $('#repEnd').value = f(end);
    })();

    // ---------- API request tester (click GET / POST / PUT / DELETE in the endpoint table) ----------
    const tryModal = new bootstrap.Modal('#tryModal');

    function openTry(method, template) {
        const first = state.all[0];
        const id = first ? first.patientId : 1;
        let path = template.replace('{patientId}', id);
        if (template.endsWith('/reports/admissions')) path += `?start=${$('#repStart').value}&end=${$('#repEnd').value}`;
        else if (template.endsWith('/reports/ailment')) path += '?ailment=fever';
        else if (template.endsWith('/reports/doctor')) path += '?doctor=' + encodeURIComponent(first ? first.assignedDoctor : 'Dr. Meera Iyer');

        const hasBody = method === 'POST' || method === 'PUT';
        const sample = first && method === 'PUT'
            ? { patientName: first.patientName, age: first.age, gender: first.gender, admissionDate: first.admissionDate, ailment: first.ailment, assignedDoctor: first.assignedDoctor }
            : { patientName: 'Neha Kulkarni', age: 29, gender: 'Female', admissionDate: todayISO(), ailment: 'Asthma', assignedDoctor: 'Dr. Sneha Nair' };

        const badge = $('#tryMethod');
        badge.textContent = method;
        badge.className = `m m-${method}`;
        $('#tryUrl').value = path;
        $('#tryBody').value = hasBody ? JSON.stringify(sample, null, 2) : '';
        $('#tryBodyWrap').classList.toggle('d-none', !hasBody);
        $('#tryWarn').classList.toggle('d-none', method !== 'DELETE');
        $('#tryStatus').classList.add('d-none');
        $('#tryTime').textContent = '';
        $('#tryOut').textContent = 'Press Send to see the response.';
        tryModal.show();
    }

    async function sendTry() {
        const method = $('#tryMethod').textContent;
        const url = $('#tryUrl').value.trim();
        const out = $('#tryOut'), statusEl = $('#tryStatus');
        if (!url.startsWith('/api/v1/patients')) {
            out.textContent = 'The URL must start with /api/v1/patients';
            return;
        }
        const opts = { method, headers: { 'Accept': 'application/json' } };
        if (method === 'POST' || method === 'PUT') {
            opts.headers['Content-Type'] = 'application/json';
            opts.body = $('#tryBody').value;
        }
        const suffix = url.slice('/api/v1/patients'.length);
        const t0 = performance.now();
        $('#btnTrySend').disabled = true;
        try {
            const res = await fetch(API_BASE + url, opts);
            const text = await res.text();
            let shown = text;
            try { shown = JSON.stringify(JSON.parse(text), null, 2); } catch (e) { /* not JSON */ }
            logRequest(method, suffix, res.status, t0);
            statusEl.textContent = `${res.status} ${STATUS_TEXT[res.status] || ''}`.trim();
            statusEl.className = `st ${res.ok ? 'st-ok' : 'st-err'}`;
            $('#tryTime').textContent = `${Math.round(performance.now() - t0)} ms`;
            out.textContent = shown || '(empty body)';
            if (method !== 'GET' && res.ok) {
                toast(`${method} request succeeded (${res.status}).`);
                refresh();
            }
        } catch (err) {
            logRequest(method, suffix, 0, t0);
            statusEl.textContent = 'No response';
            statusEl.className = 'st st-err';
            out.textContent = 'Cannot connect to the server. Start the Spring Boot application (http://localhost:8080) and try again.';
        } finally {
            $('#btnTrySend').disabled = false;
        }
    }

    $('.api-ref').addEventListener('click', (e) => {
        const b = e.target.closest('.try-btn');
        if (b) openTry(b.dataset.method, b.dataset.path);
    });
    $('#btnTrySend').addEventListener('click', sendTry);
    $('#tryUrl').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendTry(); } });

    $('#btnClearLog').addEventListener('click', resetLog);

    // init
    resetLog();
    setMode('all');
})();
