// ==================== MODUL PENGELOMPOKAN KARTU KELUARGA (js/kk.js) ====================

const KK_FULL_ACCESS_ROLES = ['admin', 'ketua', 'sekretaris', 'bendahara'];

function resolveActiveUserForKK() {
    if (typeof currentUser !== 'undefined' && currentUser && typeof currentUser === 'object') {
        return currentUser;
    }
    const candidates = [
        window.currentUser,
        window.activeUser,
        window.loggedInUser
    ];
    for (const c of candidates) {
        if (c && typeof c === 'object' && c.role) return c;
    }
    const keys = ['rt_current_user', 'currentUser', 'rt_user', 'user'];
    for (const store of [localStorage, sessionStorage]) {
        for (const k of keys) {
            try {
                const raw = store.getItem(k);
                if (!raw) continue;
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') {
                    if (parsed.role) return parsed;
                    if (parsed.user && parsed.user.role) return parsed.user;
                }
            } catch (e) {}
        }
    }
    return null;
}

function canSeeFullKkAndNik() {
    const u = resolveActiveUserForKK();
    if (u && u.role) {
        const roleLower = String(u.role).trim().toLowerCase();
        if (roleLower === 'warga') return false;
        if (KK_FULL_ACCESS_ROLES.includes(roleLower)) return true;
    }
    if (typeof isPrivilegedNikKkUser === 'function') {
        try {
            if (isPrivilegedNikKkUser()) return true;
        } catch (e) {}
    }
    // Default to showing No. KK & NIK unless role is explicitly 'warga'
    return true;
}

function formatFullNikForKK(member) {
    const rawNik = String((member && (member.nik || member.no_nik || member.noNik)) || '').trim();
    if (rawNik) return rawNik;
    return '-';
}

function getHubunganKeluargaLabel(member, index) {
    const rawStatus = (member.hubunganKK || member.statusKK || member.statusKeluarga || '').trim();
    if (rawStatus) return rawStatus;
    return index === 0 ? 'Kepala Keluarga / Suami' : 'Family Lain';
}

function getHubunganBadgeClass(label) {
    const lower = label.toLowerCase();
    if (lower.includes('kepala') || lower.includes('suami')) {
        return 'bg-sky-50 text-sky-700 border-sky-200';
    }
    if (lower.includes('istri')) {
        return 'bg-pink-50 text-pink-700 border-pink-200';
    }
    if (lower.includes('anak')) {
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    }
    return 'bg-slate-100 text-slate-600 border-slate-200';
}

function renderKKList() {
    const container = document.getElementById('kk-list-container');
    if (!container) return;
    container.innerHTML = '';

    const searchInput = document.getElementById('search-kk-input');
    const query = searchInput ? searchInput.value.toLowerCase().trim() : '';

    const groups = {};
    (Array.isArray(dataWarga) ? dataWarga : []).forEach(w => {
        const kkRaw = String(w.kk || w.no_kk || w.noKK || '').trim();
        const kkKey = kkRaw || 'KK-BELUM-DIISI';
        if (!groups[kkKey]) groups[kkKey] = [];
        groups[kkKey].push(w);
    });

    const filteredKKKeys = Object.keys(groups).filter(kkNum => {
        if (!query) return true;
        const members = groups[kkNum];
        const noRumah = members[0]?.norumah || '';

        const matchKK = kkNum.toLowerCase().includes(query);
        const matchRumah = noRumah.toLowerCase().includes(query);
        const matchNama = members.some(m =>
            (m.nama || '').toLowerCase().includes(query) ||
            String(m.nik || '').toLowerCase().includes(query)
        );

        return matchKK || matchRumah || matchNama;
    });

    const badgeKK = document.getElementById('total-kk-badge');
    if (badgeKK) badgeKK.innerText = `${filteredKKKeys.length} KK`;

    if (filteredKKKeys.length === 0) {
        container.innerHTML = `<div class="bg-white p-6 rounded-2xl text-center text-slate-400 text-xs">Kartu Keluarga tidak ditemukan.</div>`;
        return;
    }

    const showNikKk = canSeeFullKkAndNik();

    filteredKKKeys.forEach(kkNum => {
        const members = groups[kkNum];
        const isKkMissing = kkNum === 'KK-BELUM-DIISI' || kkNum.length < 16;
        const missingNikCount = members.filter(m => {
            const n = String(m.nik || '').trim();
            return !n || n.length < 16;
        }).length;
        const displayKK = showNikKk ? kkNum : 'Disembunyikan';

        const card = document.createElement('div');
        card.className = "bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3";

        const membersHTML = members.map((m, idx) => {
            const statusHubungan = getHubunganKeluargaLabel(m, idx);
            const badgeClass = getHubunganBadgeClass(statusHubungan);
            const rawNik = formatFullNikForKK(m);
            const nikValid = rawNik !== '-' && rawNik.length >= 16;
            const displayNik = showNikKk
                ? rawNik
                : (typeof maskNIK === 'function' ? maskNIK(rawNik, m.id) : 'NIK Disembunyikan');

            return `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between text-xs py-2 border-b border-slate-50 last:border-0 gap-1.5">
                <div class="flex items-center flex-wrap gap-2 min-w-0">
                    <i class="fa-solid fa-user text-slate-400 text-[10px]"></i>
                    <span class="font-semibold text-slate-800">${m.nama || '-'}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeClass}">
                        ${statusHubungan}
                    </span>
                    ${!nikValid ? '<span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">Cek NIK</span>' : ''}
                </div>
                <div class="text-slate-800 font-mono text-[11px] font-semibold whitespace-nowrap">
                    ${showNikKk ? `NIK: ${displayNik}` : displayNik} <span class="font-sans font-normal text-slate-500">(${m.gender || '-'})</span>
                </div>
            </div>
        `;
        }).join('');

        card.innerHTML = `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
                <div class="flex items-center flex-wrap gap-2">
                    <span class="text-[11px] font-bold font-mono tracking-wide text-sky-700 bg-sky-50 border border-sky-200/80 px-2.5 py-0.5 rounded">No. KK: ${displayKK}</span>
                    ${isKkMissing ? '<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold">No. KK Perlu Dilengkapi</span>' : ''}
                    ${missingNikCount > 0 ? `<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">${missingNikCount} NIK Belum 16 Digit</span>` : ''}
                </div>
                <span class="text-xs text-slate-500 font-medium"><i class="fa-solid fa-house-chimney text-slate-400 mr-1"></i> Rumah ${members[0]?.norumah || '-'}</span>
            </div>

            <div class="space-y-1">
                <p class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Anggota Keluarga (${members.length} Orang):</p>
                ${membersHTML}
            </div>
        `;

        container.appendChild(card);
    });
}
