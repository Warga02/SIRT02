// ==================== MODUL PENGELOMPOKAN KARTU KELUARGA (js/kk.js) ====================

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
    dataWarga.forEach(w => {
        const kkKey = (w.kk || '').trim() || 'KK-BELUM-DIISI';
        if (!groups[kkKey]) groups[kkKey] = [];
        groups[kkKey].push(w);
    });

    const filteredKKKeys = Object.keys(groups).filter(kkNum => {
        if (!query) return true;
        const members = groups[kkNum];
        const noRumah = members[0]?.norumah || '';

        const matchKK = kkNum.toLowerCase().includes(query);
        const matchRumah = noRumah.toLowerCase().includes(query);
        const matchNama = members.some(m => m.nama.toLowerCase().includes(query));

        return matchKK || matchRumah || matchNama;
    });

    const badgeKK = document.getElementById('total-kk-badge');
    if (badgeKK) badgeKK.innerText = `${filteredKKKeys.length} KK`;

    if (filteredKKKeys.length === 0) {
        container.innerHTML = `<div class="bg-white p-6 rounded-2xl text-center text-slate-400 text-xs">Kartu Keluarga tidak ditemukan.</div>`;
        return;
    }

    filteredKKKeys.forEach(kkNum => {
        const members = groups[kkNum];
        const kepalaKeluarga = members[0]?.nama || '-';
        const showNikKk = canViewNikKk();
        const isKkMissing = kkNum === 'KK-BELUM-DIISI' || kkNum.length < 16;
        const missingNikCount = members.filter(m => !m.nik || String(m.nik).trim().length < 16).length;
        const displayKK = showNikKk ? kkNum : 'Disembunyikan';

        const card = document.createElement('div');
        card.className = "bg-white p-5 rounded-2xl border border-slate-100 shadow-sm space-y-3";

        let membersHTML = members.map((m, idx) => {
            const statusHubungan = getHubunganKeluargaLabel(m, idx);
            const badgeClass = getHubunganBadgeClass(statusHubungan);
            const nikValid = m.nik && String(m.nik).trim().length >= 16;

            return `
            <div class="flex items-center justify-between text-xs py-1.5 border-b border-slate-50 last:border-0 gap-2">
                <div class="flex items-center flex-wrap gap-2">
                    <i class="fa-solid fa-user text-slate-400 text-[10px]"></i>
                    <span class="font-semibold text-slate-700">${m.nama}</span>
                    <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeClass}">
                        ${statusHubungan}
                    </span>
                    ${!nikValid ? '<span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">Cek NIK</span>' : ''}
                </div>
                <div class="text-slate-500 font-mono text-[11px] whitespace-nowrap">
                    ${showNikKk ? maskNIK(m.nik, m.id) : 'NIK Disembunyikan'} (${m.gender})
                </div>
            </div>
        `;
        }).join('');

        card.innerHTML = `
            <div class="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
                <div class="flex items-center flex-wrap gap-2">
                    <span class="text-[10px] font-bold uppercase tracking-wider text-sky-600 bg-sky-50 px-2 py-0.5 rounded">No. KK: ${displayKK}</span>
                    <span class="text-xs font-bold text-slate-700">KK: ${kepalaKeluarga}</span>
                    ${isKkMissing ? '<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold">No. KK Perlu Dilengkapi</span>' : ''}
                    ${missingNikCount > 0 ? `<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-semibold">${missingNikCount} NIK Belum 16 Digit</span>` : ''}
                </div>
                <span class="text-xs text-slate-500"><i class="fa-solid fa-house-chimney text-slate-400 mr-1"></i> Rumah ${members[0]?.norumah || '-'}</span>
            </div>

            <div class="space-y-1">
                <p class="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Anggota Keluarga (${members.length} Orang):</p>
                ${membersHTML}
            </div>
        `;

        container.appendChild(card);
    });
}
