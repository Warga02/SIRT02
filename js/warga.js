const RT_PRIVILEGED_NIK_KK_ROLES = ['admin', 'ketua', 'sekretaris', 'bendahara'];

function isPrivilegedNikKkUser() {
    const u = (typeof currentUser !== 'undefined' && currentUser)
        ? currentUser
        : (() => {
            try {
                const raw = localStorage.getItem('rt_current_user') || sessionStorage.getItem('rt_current_user');
                return raw ? JSON.parse(raw) : null;
            } catch (e) {
                return null;
            }
        })();
    if (!u || !u.role) return false;
    const roleLower = String(u.role).trim().toLowerCase();
    return RT_PRIVILEGED_NIK_KK_ROLES.includes(roleLower);
}

function canViewNikKk() {
    if (isPrivilegedNikKkUser()) return true;
    if (typeof currentUser === 'undefined' || !currentUser) return false;
    if (String(currentUser.role || '').trim().toLowerCase() === 'warga') return false;
    return true;
}

function maskNIK(nik, id) {
    const cleanNik = nik || '';
    if (isPrivilegedNikKkUser() || unmaskedNiks[id]) return cleanNik;
    if (!cleanNik || cleanNik.length < 16) return cleanNik;
    return cleanNik.substring(0, 6) + '******' + cleanNik.substring(12);
}

function toggleUnmask(id) {
    unmaskedNiks[id] = !unmaskedNiks[id];
    renderWargaTable();
}

function renderWargaFilterToolbar() {
    const container = document.getElementById('warga-filter-toolbar');
    if (!container) return;

    const prevSearch = document.getElementById('search-input')?.value || '';
    const prevGender = document.getElementById('filter-gender')?.value || '';
    const isGridMode = typeof currentViewMode !== 'undefined' && currentViewMode === 'grid';

    container.innerHTML = `
        <div class="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
            <div class="relative w-full md:w-80">
                <i class="fa-solid fa-magnifying-glass absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm"></i>
                <input type="text" id="search-input" placeholder="Cari nama, NIK, KK, No. rumah, Bansos..." class="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 transition">
            </div>

            <div class="flex flex-wrap items-center justify-end gap-2 w-full md:w-auto">
                <select id="filter-gender" class="px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-sky-500 font-medium text-slate-600">
                    <option value="">Semua Gender</option>
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                </select>

                <div class="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button type="button" onclick="setViewMode('table')" id="btn-view-table" class="px-3 py-1 text-xs font-semibold rounded-lg transition ${!isGridMode ? 'bg-white shadow-xs text-sky-600' : 'text-slate-500 hover:text-slate-800'}">
                        <i class="fa-solid fa-list mr-1"></i> Tabel
                    </button>
                    <button type="button" onclick="setViewMode('grid')" id="btn-view-grid" class="px-3 py-1 text-xs font-semibold rounded-lg transition ${isGridMode ? 'bg-white shadow-xs text-sky-600' : 'text-slate-500 hover:text-slate-800'}">
                        <i class="fa-solid fa-grip mr-1"></i> Card
                    </button>
                </div>

                <div id="warga-toolbar-actions" class="flex items-center gap-2"></div>
            </div>
        </div>
    `;

    const searchEl = document.getElementById('search-input');
    const genderEl = document.getElementById('filter-gender');

    if (searchEl) {
        searchEl.value = prevSearch;
        searchEl.addEventListener('input', () => {
            renderWargaTable();
        });
    }
    if (genderEl) {
        genderEl.value = prevGender;
        genderEl.addEventListener('change', () => {
            renderWargaTable();
        });
    }

    updateTopbarWargaActions();
}

function filterWargaData() {
    const searchVal = (document.getElementById('search-input')?.value || '').toLowerCase().trim();
    const genderVal = document.getElementById('filter-gender')?.value || '';
    const showNikKk = typeof canViewNikKk === 'function' ? canViewNikKk() : true;
    const canManageWarga = typeof canWritePage === 'function'
        ? canWritePage('warga')
        : Boolean(currentUser && ['admin', 'ketua', 'sekretaris'].includes(currentUser.role));

    return dataWarga.filter(w => {
        const bansosRaw = String(w.bansos || '').toLowerCase();
        const bansosKeywords = bansosRaw === 'ya'
            ? 'ya penerima bansos'
            : 'tidak bukan bansos';

        const matchSearch =
            !searchVal ||
            (w.nama || '').toLowerCase().includes(searchVal) ||
            (w.norumah || '').toLowerCase().includes(searchVal) ||
            (canManageWarga && (
                bansosRaw.includes(searchVal) ||
                bansosKeywords.includes(searchVal)
            )) ||
            (showNikKk && (
                (w.nik || '').toLowerCase().includes(searchVal) ||
                (w.kk || '').toLowerCase().includes(searchVal)
            ));
        
        const matchGender = !genderVal || w.gender === genderVal;
        return matchSearch && matchGender;
    });
}

// ==================== TOPBAR ACTIONS UNTUK WARGA ====================
function updateTopbarWargaActions() {
    const topbarActions = document.getElementById('topbar-actions');
    const toolbarActions = document.getElementById('warga-toolbar-actions');

    if (topbarActions) {
        topbarActions.classList.add('hidden');
        topbarActions.classList.remove('flex');
        topbarActions.innerHTML = '';
    }

    if (!toolbarActions) return;

    const wargaView = document.getElementById('view-warga');
    const isWargaTabActive = wargaView && !wargaView.classList.contains('hidden');

    const canManageWarga = typeof canWritePage === 'function'
        ? canWritePage('warga')
        : Boolean(currentUser && ['admin', 'ketua', 'sekretaris'].includes(currentUser.role));

    if (isWargaTabActive && canManageWarga) {
        toolbarActions.classList.remove('hidden');
        toolbarActions.classList.add('flex');
        toolbarActions.innerHTML = `
            <button type="button" onclick="openWargaModal()" class="bg-sky-600 hover:bg-sky-700 text-white px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 shadow-sm transition">
                <i class="fa-solid fa-user-plus text-xs"></i>
                <span>Tambah Warga</span>
            </button>
            <div class="relative inline-block" data-io-dropdown>
                <button type="button" onclick="toggleIODropdown('warga-io-menu', event)" class="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-3 py-2 rounded-xl text-xs font-semibold flex items-center space-x-2 shadow-sm transition" title="Export atau Import Data Warga">
                    <i class="fa-solid fa-file-excel text-emerald-600 text-xs"></i>
                    <span>Export / Import</span>
                    <i class="fa-solid fa-chevron-down text-[10px] text-slate-400"></i>
                </button>
                <div id="warga-io-menu" class="hidden absolute right-0 mt-1.5 w-44 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-30">
                    <button type="button" onclick="closeAllIODropdowns(); exportToCSV()" class="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-700 flex items-center space-x-2 transition">
                        <i class="fa-solid fa-file-export text-emerald-600 w-4"></i>
                        <span>Export CSV</span>
                    </button>
                    <button type="button" onclick="closeAllIODropdowns(); triggerImportWargaCSV()" class="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-700 flex items-center space-x-2 transition">
                        <i class="fa-solid fa-file-import text-sky-600 w-4"></i>
                        <span>Import CSV</span>
                    </button>
                    <button type="button" onclick="downloadCSVTemplate('warga')" class="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-600 hover:bg-slate-50 flex items-center space-x-2 transition border-t border-slate-100">
                        <i class="fa-solid fa-download text-slate-400 w-4"></i>
                        <span>Unduh Template CSV</span>
                    </button>
                </div>
                <input type="file" id="import-warga-file" accept=".csv,text/csv" class="hidden" onchange="importWargaFromCSV(event)">
            </div>
        `;
    } else {
        toolbarActions.classList.add('hidden');
        toolbarActions.classList.remove('flex');
        toolbarActions.innerHTML = '';
    }
}

function buildWargaElegantCardHtml(w, idx, showNikKk, canManageWarga) {
    const initial = (w.nama || '?').trim().charAt(0).toUpperCase() || '?';
    const statusBadgeClass = w.statustinggal === 'Tetap'
        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
        : w.statustinggal === 'Kontrak'
            ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
            : 'bg-purple-50 text-purple-700 border border-purple-200/80';

    return `
        <article class="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-3.5 space-y-3 warga-mobile-card">
            <div class="flex items-start justify-between gap-2.5">
                <div class="flex items-center gap-3 min-w-0">
                    <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs">
                        ${initial}
                    </div>
                    <div class="min-w-0">
                        <div class="flex items-center gap-1.5">
                            <span class="text-[11px] font-bold text-slate-400">#${idx + 1}</span>
                            <h4 class="font-extrabold text-slate-900 text-sm leading-snug truncate">${w.nama || '-'}</h4>
                        </div>
                        <p class="text-xs text-slate-500 mt-0.5 whitespace-nowrap">
                            ${w.gender || '-'} • <span class="font-medium text-slate-700">${w.hp || '-'}</span>
                        </p>
                    </div>
                </div>
                <span class="px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${statusBadgeClass}">
                    ${w.statustinggal || '-'}
                </span>
            </div>

            <div class="rounded-xl bg-slate-50/90 border border-slate-100 p-2.5 space-y-1.5 text-xs">
                <div class="flex items-center justify-between gap-2">
                    <span class="text-slate-500 font-medium shrink-0">Alamat / No. Rumah</span>
                    <span class="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-800 font-bold whitespace-nowrap">Blok ${w.norumah || '-'}</span>
                </div>
                <div class="flex items-center justify-between gap-2">
                    <span class="text-slate-500 font-medium shrink-0">Pekerjaan</span>
                    <span class="font-semibold text-slate-800 text-right">${w.pekerjaan || '-'}</span>
                </div>
                ${showNikKk ? `
                <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                    <span class="text-slate-500 font-medium shrink-0">NIK</span>
                    <div class="flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                        <span>${maskNIK(w.nik, w.id)}</span>
                        <button type="button" onclick="toggleUnmask(${w.id})" class="p-1 text-slate-400 hover:text-sky-600 rounded" title="Lihat / Sembunyikan NIK">
                            <i class="fa-regular ${unmaskedNiks[w.id] ? 'fa-eye-slash' : 'fa-eye'}"></i>
                        </button>
                    </div>
                </div>
                <div class="flex items-center justify-between gap-2">
                    <span class="text-slate-500 font-medium shrink-0">No. KK</span>
                    <span class="font-mono text-[11px] font-semibold text-slate-700 whitespace-nowrap">${w.kk || '-'}</span>
                </div>
                ` : `
                <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                    <span class="text-slate-500 font-medium shrink-0">NIK & KK</span>
                    <span class="px-2 py-0.5 bg-slate-200/70 text-slate-500 rounded text-[11px] italic">Disembunyikan</span>
                </div>
                `}
                ${canManageWarga ? `
                <div class="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                    <span class="text-slate-500 font-medium shrink-0">Status Bansos</span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                        w.bansos === 'Ya'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-slate-200/70 text-slate-600'
                    }">
                        ${w.bansos === 'Ya' ? 'Penerima Bansos' : 'Bukan Penerima'}
                    </span>
                </div>
                ` : ''}
            </div>

            <div class="flex items-center justify-end gap-1.5 pt-0.5">
                <button type="button" onclick="openDetailModal(${w.id})" class="px-3 py-1.5 text-xs font-bold rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200/70 transition">
                    <i class="fa-solid fa-circle-info mr-1"></i>Detail
                </button>
                ${canManageWarga ? `
                <button type="button" onclick="openWargaModal(${w.id})" class="px-3 py-1.5 text-xs font-bold rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200/70 transition">
                    <i class="fa-solid fa-pen-to-square mr-1"></i>Edit
                </button>
                <button type="button" onclick="deleteWarga(${w.id})" class="px-3 py-1.5 text-xs font-bold rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/70 transition">
                    <i class="fa-solid fa-trash mr-1"></i>Hapus
                </button>
                ` : ''}
            </div>
        </article>
    `;
}

function renderWargaTable() {
    if (!document.getElementById('search-input')) {
        renderWargaFilterToolbar();
    }
    if (typeof updateTopbarWargaActions === 'function') {
        updateTopbarWargaActions();
    }

    const showNikKk = canViewNikKk();
    const list = filterWargaData();
    const tbody = document.getElementById('warga-table-body');
    const gridContainer = document.getElementById('warga-grid-container');
    const tableContainer = document.getElementById('warga-table-container');

    if (!tbody || !gridContainer) return;
    tbody.innerHTML = '';
    gridContainer.innerHTML = '';

    let mobileCardsWrap = document.getElementById('warga-mobile-cards');
    if (!mobileCardsWrap && tableContainer) {
        mobileCardsWrap = document.createElement('div');
        mobileCardsWrap.id = 'warga-mobile-cards';
        mobileCardsWrap.className = 'block md:hidden space-y-3 p-3 bg-slate-50/60';
        tableContainer.insertBefore(mobileCardsWrap, tableContainer.firstChild);
    }
    if (mobileCardsWrap) {
        mobileCardsWrap.innerHTML = '';
    }

    const canManageWarga = typeof canWritePage === 'function'
        ? canWritePage('warga')
        : Boolean(currentUser && ['admin', 'ketua', 'sekretaris'].includes(currentUser.role));
    const thBansos = document.getElementById('th-bansos-col');
    if (thBansos) {
        if (canManageWarga) {
            thBansos.classList.remove('hidden');
        } else {
            thBansos.classList.add('hidden');
        }
    }

    const colCount = canManageWarga ? 8 : 7;

    if (list.length === 0) {
        tbody.innerHTML = `<tr><td colspan="${colCount}" class="text-center py-6 text-slate-400 text-xs">Tidak ada data warga yang sesuai.</td></tr>`;
        if (mobileCardsWrap) {
            mobileCardsWrap.innerHTML = `<div class="text-center py-6 text-slate-400 text-xs bg-white rounded-2xl border border-slate-100">Tidak ada data warga yang sesuai.</div>`;
        }
        gridContainer.innerHTML = `<div class="col-span-full text-center py-6 text-slate-400 text-xs">Tidak ada data warga yang sesuai.</div>`;
        return;
    }

    list.forEach((w, idx) => {
        const tr = document.createElement('tr');
        tr.className = "hover:bg-slate-50/80 transition border-b border-slate-100";
        tr.innerHTML = `
            <td class="py-3 px-3 text-center text-xs font-semibold text-slate-500 whitespace-nowrap">${idx + 1}</td>
            <td class="py-3 px-4">
                <div class="flex items-center space-x-3 min-w-[170px]">
                    <div class="w-8 h-8 rounded-full bg-sky-100 text-sky-700 font-bold text-xs flex items-center justify-center shrink-0">
                        ${(w.nama || '?').charAt(0)}
                    </div>
                    <div class="min-w-0">
                        <p class="font-bold text-slate-800 text-sm whitespace-nowrap">${w.nama}</p>
                        <p class="text-[11px] text-slate-400 whitespace-nowrap">${w.gender} • ${w.hp}</p>
                    </div>
                </div>
            </td>
            <td class="py-3 px-4 font-mono text-xs whitespace-nowrap">
                ${showNikKk ? `
                <div class="flex items-center space-x-1.5">
                    <span>${maskNIK(w.nik, w.id)}</span>
                    <button onclick="toggleUnmask(${w.id})" class="text-slate-400 hover:text-sky-600 px-1">
                        <i class="fa-regular ${unmaskedNiks[w.id] ? 'fa-eye-slash' : 'fa-eye'}"></i>
                    </button>
                </div>
                <p class="text-[10px] text-slate-400 whitespace-nowrap">KK: ${w.kk}</p>
                ` : `
                <span class="px-2 py-0.5 bg-slate-100 text-slate-400 rounded text-[11px] font-sans italic whitespace-nowrap">Disembunyikan</span>
                `}
            </td>
            <td class="py-3 px-4 whitespace-nowrap">
                <span class="px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md font-semibold text-xs whitespace-nowrap">Blok ${w.norumah}</span>
            </td>
            <td class="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">${w.pekerjaan}</td>
            <td class="py-3 px-4 whitespace-nowrap">
                <span class="px-2 py-0.5 rounded-full text-[11px] font-medium whitespace-nowrap ${
                    w.statustinggal === 'Tetap' ? 'bg-emerald-50 text-emerald-700' :
                    w.statustinggal === 'Kontrak' ? 'bg-amber-50 text-amber-700' : 'bg-purple-50 text-purple-700'
                }">
                    ${w.statustinggal}
                </span>
            </td>
            ${canManageWarga ? `
            <td class="py-3 px-4 text-center whitespace-nowrap">
                <span class="px-2.5 py-1 rounded-full text-[10px] font-bold whitespace-nowrap ${
                    w.bansos === 'Ya' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-slate-100 text-slate-500 border border-slate-200'
                }">
                    ${w.bansos === 'Ya' ? '<i class="fa-solid fa-circle-check text-emerald-600 mr-1"></i>Penerima' : 'Bukan'}
                </span>
            </td>
            ` : ''}
            <td class="py-3 px-4 text-center space-x-1 whitespace-nowrap">
                <button onclick="openDetailModal(${w.id})" title="Detail" class="p-1.5 text-sky-600 hover:bg-sky-50 rounded-lg"><i class="fa-solid fa-circle-info"></i></button>
                ${canManageWarga ? `
                <button onclick="openWargaModal(${w.id})" title="Edit" class="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg"><i class="fa-solid fa-pen-to-square"></i></button>
                <button onclick="deleteWarga(${w.id})" title="Hapus" class="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"><i class="fa-solid fa-trash"></i></button>
                ` : ''}
            </td>
        `;
        tbody.appendChild(tr);

        if (mobileCardsWrap) {
            mobileCardsWrap.insertAdjacentHTML('beforeend', buildWargaElegantCardHtml(w, idx, showNikKk, canManageWarga));
        }

        const card = document.createElement('div');
        card.className = "bg-white p-4 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition space-y-3";
        card.innerHTML = `
            <div class="flex justify-between items-start gap-2">
                <div class="flex items-center space-x-3 min-w-0">
                    <div class="w-10 h-10 rounded-full bg-sky-100 text-sky-700 font-bold text-sm flex items-center justify-center shrink-0">
                        ${(w.nama || '?').charAt(0)}
                    </div>
                    <div class="min-w-0">
                        <h4 class="font-bold text-slate-800 text-sm truncate">${w.nama}</h4>
                        <span class="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600 font-medium whitespace-nowrap">Blok ${w.norumah}</span>
                    </div>
                </div>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                    w.statustinggal === 'Tetap' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                }">${w.statustinggal}</span>
            </div>

            <div class="text-xs space-y-1 font-mono text-slate-500 pt-2 border-t border-slate-50">
                <p class="flex justify-between gap-2">
                    <span class="shrink-0">NIK:</span>
                    <strong class="${showNikKk ? 'text-slate-700 whitespace-nowrap' : 'text-slate-400 font-sans italic'}">
                        ${showNikKk ? maskNIK(w.nik, w.id) : 'Disembunyikan'}
                    </strong>
                </p>
                ${showNikKk ? `<p class="flex justify-between gap-2"><span class="shrink-0">KK:</span> <span class="text-slate-600 whitespace-nowrap">${w.kk}</span></p>` : ''}
                <p class="flex justify-between gap-2"><span class="shrink-0">Pekerjaan:</span> <span class="font-sans text-slate-600 text-right">${w.pekerjaan}</span></p>
            </div>

            <div class="flex justify-end space-x-2 pt-2 border-t border-slate-100">
                <button onclick="openDetailModal(${w.id})" class="px-2.5 py-1 text-xs bg-sky-50 text-sky-600 font-semibold rounded-lg">Detail</button>
                ${canManageWarga ? `
                <button onclick="openWargaModal(${w.id})" class="px-2.5 py-1 text-xs bg-amber-50 text-amber-600 font-semibold rounded-lg">Edit</button>
                <button onclick="deleteWarga(${w.id})" class="px-2.5 py-1 text-xs bg-rose-50 text-rose-600 font-semibold rounded-lg">Hapus</button>
                ` : ''}
            </div>
        `;
        gridContainer.appendChild(card);
    });
}

function setViewMode(mode) {
    viewMode = mode;
    if (mode === 'table') {
        document.getElementById('warga-table-container').classList.remove('hidden');
        document.getElementById('warga-grid-container').classList.add('hidden');
        document.getElementById('btn-view-table').className = "px-3 py-1 text-xs font-semibold rounded-lg bg-white shadow-xs text-sky-600 transition";
        document.getElementById('btn-view-grid').className = "px-3 py-1 text-xs font-semibold rounded-lg text-slate-500 hover:text-slate-800 transition";
    } else {
        document.getElementById('warga-table-container').classList.add('hidden');
        document.getElementById('warga-grid-container').classList.remove('hidden');
        document.getElementById('btn-view-grid').className = "px-3 py-1 text-xs font-semibold rounded-lg bg-white shadow-xs text-sky-600 transition";
        document.getElementById('btn-view-table').className = "px-3 py-1 text-xs font-semibold rounded-lg text-slate-500 hover:text-slate-800 transition";
    }
}

function openWargaModal(id = null) {
   const canManageBansos = typeof canWritePage === 'function'
        ? canWritePage('warga')
        : Boolean(currentUser && ['admin', 'ketua', 'sekretaris'].includes(currentUser.role));
    const bansosGroup = document.getElementById('form-bansos-group');
    if (bansosGroup) {
        if (canManageBansos) {
            bansosGroup.classList.remove('hidden');
        } else {
            bansosGroup.classList.add('hidden');
        }
    }
    const modal = document.getElementById('modal-warga');
    const title = document.getElementById('modal-warga-title');
    const elHub = document.getElementById('form-hubungankk');
    if (!modal) return;
    
    if (id) {
        title.innerText = "Edit Data Warga";
        const w = dataWarga.find(item => item.id === id);
        if (w) {
            document.getElementById('warga-id').value = w.id;
            document.getElementById('form-nik').value = w.nik;
            document.getElementById('form-kk').value = w.kk;
            document.getElementById('form-nama').value = w.nama;
            document.getElementById('form-ttl').value = w.ttl;
            document.getElementById('form-gender').value = w.gender;
            document.getElementById('form-agama').value = w.agama;
            document.getElementById('form-pekerjaan').value = w.pekerjaan;
            document.getElementById('form-norumah').value = w.norumah;
            document.getElementById('form-statustinggal').value = w.statustinggal;
            document.getElementById('form-hp').value = w.hp;
            document.getElementById('form-bansos').value = w.bansos;
            document.getElementById('form-goldarah').value = w.goldarah || 'O';
            if (elHub) elHub.value = w.hubunganKK || 'Suami';
        }

    } else {
        if (title) title.innerText = "Tambah Data Warga Baru";
        const formEl = document.getElementById('warga-form');
        if (formEl) formEl.reset();
        if (document.getElementById('warga-id')) document.getElementById('warga-id').value = '';
        if (elHub) elHub.value = 'Suami';
    }

    modal.classList.remove('hidden');
}

function closeWargaModal() {
    document.getElementById('modal-warga').classList.add('hidden');
}

function handleWargaSubmit(e) {
    e.preventDefault();
    if (typeof guardWritePermission === 'function' && !guardWritePermission('warga')) return;
    const id = document.getElementById('warga-id').value;

    const newWarga = {
        id: id ? parseInt(id) : Date.now(),
        nik: document.getElementById('form-nik').value,
        kk: document.getElementById('form-kk').value,
        nama: document.getElementById('form-nama').value,
        ttl: document.getElementById('form-ttl').value,
        gender: document.getElementById('form-gender').value,
        agama: document.getElementById('form-agama').value,
        pekerjaan: document.getElementById('form-pekerjaan').value,
        norumah: document.getElementById('form-norumah').value,
        statustinggal: document.getElementById('form-statustinggal').value,
        hp: document.getElementById('form-hp').value,
        bansos: document.getElementById('form-bansos').value,
        goldarah: document.getElementById('form-goldarah').value,
        hubunganKK: document.getElementById('form-hubungankk')?.value || 'Family Lain'
    };

    if (id) {
        const idx = dataWarga.findIndex(w => w.id === parseInt(id));
        if (idx !== -1) dataWarga[idx] = newWarga;
    } else {
        dataWarga.push(newWarga);
    }

    saveState();
    renderWargaTable();
    renderDashboardStats();
    renderKKList();
    populateDropdowns();
    renderIuranTable();
    renderArisanTable();
    updateCharts();
    closeWargaModal();
    showToast('Data warga berhasil disimpan!');
}

async function deleteWarga(id) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('warga')) return;
    if (confirm("Apakah Anda yakin ingin menghapus data warga ini?")) {
        dataWarga = dataWarga.filter(w => w.id !== id);
        dataIuranMatrix = dataIuranMatrix.filter(i => i.wargaId !== id);
        dataArisanMatrix = dataArisanMatrix.filter(a => a.wargaId !== id);
        localStorage.setItem('rt_warga', JSON.stringify(dataWarga));

        if (typeof initSupabaseClient === 'function') {
            const client = initSupabaseClient();
            if (client) {
                try {
                    await Promise.all([
                        client.from('iuran_bulanan').delete().eq('warga_id', Number(id)),
                        client.from('arisan_bulanan').delete().eq('warga_id', Number(id))
                    ]);
                } catch (err) {
                    console.warn('Gagal menghapus data matriks warga di Supabase:', err);
                }
            }
        }
        if (typeof deleteRecordFromSupabase === 'function') {
            await deleteRecordFromSupabase('warga', id);
        }
        if (typeof saveState === 'function') saveState();
        renderWargaTable();
        renderDashboardStats();
        renderKKList();
        populateDropdowns();
        renderIuranTable();
        renderArisanTable();
        updateCharts();
        showToast('Data warga berhasil dihapus.');
    }
}

function openDetailModal(id) {
    const showNikKk = canViewNikKk();
    const w = dataWarga.find(item => item.id === id);
    if (!w) return;

    document.getElementById('detail-nama').innerText = w.nama;
    document.getElementById('detail-nik').innerText = showNikKk ? w.nik : 'Disembunyikan';
    document.getElementById('detail-kk').innerText = showNikKk ? w.kk : 'Disembunyikan';
    document.getElementById('detail-ttl').innerText = w.ttl;
    document.getElementById('detail-norumah').innerText = `Blok ${w.norumah}`;
    document.getElementById('detail-pekerjaan').innerText = w.pekerjaan;
    document.getElementById('detail-goldarah').innerText = w.goldarah || 'O';
    
    const badge = document.getElementById('detail-status-badge');
    badge.innerText = `Status Tinggal: ${w.statustinggal}`;
    badge.className = `text-xs inline-block px-2.5 py-0.5 rounded-full font-medium mt-1 ${
        w.statustinggal === 'Tetap' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
    }`;

    document.getElementById('detail-foto').src = `https://ui-avatars.com/api/?name=${encodeURIComponent(w.nama)}&background=0284c7&color=fff`;

    const cleanHp = w.hp.replace(/[^0-9]/g, '').replace(/^0/, '62');
    document.getElementById('detail-wa-link').href = `https://wa.me/${cleanHp}`;

    document.getElementById('modal-detail').classList.remove('hidden');
}

function closeDetailModal() {
    document.getElementById('modal-detail').classList.add('hidden');
}




function triggerImportWargaCSV() {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('warga')) return;
    const input = document.getElementById('import-warga-file');
    if (input) {
        input.value = '';
        input.click();
    }
}

function normalizeHubunganKKValue(rawVal) {
    const cleaned = String(rawVal || '').trim();
    if (!cleaned) return '';
    const lower = cleaned.toLowerCase().replace(/\s+/g, ' ');
    if (lower.includes('suami') || lower.includes('kepala keluarga')) return 'Suami';
    if (lower.includes('istri')) return 'Istri';
    if (lower.includes('anak')) return 'Anak';
    if (lower.includes('famili') || lower.includes('family') || lower.includes('lain')) return 'Family Lain';
    return cleaned;
}

function resolveWargaColumnIndex(headers, aliases, fallbackIdx) {
    if (Array.isArray(headers) && headers.length) {
        const normalizedHeaders = headers.map(h =>
            String(h || '').toLowerCase().replace(/[^a-z0-9]/g, '')
        );
        for (const alias of aliases) {
            const normAlias = String(alias || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const foundIdx = normalizedHeaders.findIndex(h => h === normAlias || h.includes(normAlias));
            if (foundIdx !== -1) return foundIdx;
        }
    }
    return fallbackIdx;
}

function importWargaFromCSV(event) {
    if (typeof guardWritePermission === 'function' && !guardWritePermission('warga')) return;
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        const rows = typeof parseCSVRows === 'function' ? parseCSVRows(e.target.result) : [];
        if (rows.length < 2) {
            if (typeof showToast === 'function') showToast('File CSV warga kosong atau tidak memiliki data.', 'error');
            return;
        }

        const headerRow = rows[0] || [];
        const idxId = resolveWargaColumnIndex(headerRow, ['id'], 0);
        const idxNik = resolveWargaColumnIndex(headerRow, ['nik'], 1);
        const idxKk = resolveWargaColumnIndex(headerRow, ['nokk', 'kk', 'nomorkk'], 2);
        const idxNama = resolveWargaColumnIndex(headerRow, ['nama', 'namawarga', 'namalengkap'], 3);
        const idxTtl = resolveWargaColumnIndex(headerRow, ['ttl', 'tempatanggallahir', 'tanggallahir'], 4);
        const idxGender = resolveWargaColumnIndex(headerRow, ['gender', 'jeniskelamin', 'jk'], 5);
        const idxAgama = resolveWargaColumnIndex(headerRow, ['agama'], 6);
        const idxPekerjaan = resolveWargaColumnIndex(headerRow, ['pekerjaan', 'profesi'], 7);
        const idxNoRumah = resolveWargaColumnIndex(headerRow, ['norumah', 'alamat', 'blok', 'no'], 8);
        const idxStatusTinggal = resolveWargaColumnIndex(headerRow, ['statustinggal', 'status'], 9);
        const idxHp = resolveWargaColumnIndex(headerRow, ['nohp', 'hp', 'telepon', 'wa', 'whatsapp'], 10);
        const idxBansos = resolveWargaColumnIndex(headerRow, ['bansos'], 11);
        const idxGolDarah = resolveWargaColumnIndex(headerRow, ['goldarah', 'golongandarah'], 12);
        const idxHubunganKK = resolveWargaColumnIndex(
            headerRow,
            ['statushubungankk', 'hubungankk', 'hubungan', 'statuskk', 'shdk', 'hubungankeluarga'],
            13
        );

        const dataRows = rows.slice(1).filter(cols => {
            const cNama = (cols[idxNama] ?? cols[3] ?? '').trim();
            const cNik = (cols[idxNik] ?? cols[1] ?? '').trim();
            return cNama !== '' || cNik !== '';
        });

        if (!dataRows.length) {
            if (typeof showToast === 'function') showToast('Tidak ada baris data warga valid yang ditemukan.', 'error');
            return;
        }
        if (typeof confirmImportSummary === 'function' && !confirmImportSummary('Data Warga', `Jumlah baris terbaca: ${dataRows.length} data warga.`)) {
            return;
        }

        let importedCount = 0;
        let updatedCount = 0;

        dataRows.forEach((cols, idx) => {
            const nama = (cols[idxNama] ?? cols[3] ?? '').trim();
            const nik = (cols[idxNik] ?? cols[1] ?? '').trim();
            if (!nama && !nik) return;

            const parsedId = parseInt(cols[idxId] ?? cols[0] ?? '', 10);
            const rawHubungan = cols[idxHubunganKK] ?? '';
            const normalizedHubungan = normalizeHubunganKKValue(rawHubungan);

            const wargaObj = {
                id: !isNaN(parsedId) ? parsedId : Date.now() + idx,
                nik: nik,
                kk: (cols[idxKk] ?? cols[2] ?? '').trim(),
                nama: nama,
                ttl: (cols[idxTtl] ?? cols[4] ?? '').trim(),
                gender: (cols[idxGender] ?? cols[5] ?? '').trim() || 'Laki-laki',
                agama: (cols[idxAgama] ?? cols[6] ?? '').trim() || 'Islam',
                pekerjaan: (cols[idxPekerjaan] ?? cols[7] ?? '').trim(),
                norumah: (cols[idxNoRumah] ?? cols[8] ?? '').trim(),
                statustinggal: (cols[idxStatusTinggal] ?? cols[9] ?? '').trim() || 'Tetap',
                hp: (cols[idxHp] ?? cols[10] ?? '').trim(),
                bansos: (cols[idxBansos] ?? cols[11] ?? '').trim() || 'Tidak',
                goldarah: (cols[idxGolDarah] ?? cols[12] ?? '').trim() || '-',
                hubunganKK: normalizedHubungan || 'Family Lain'
            };

            const existingIdx = dataWarga.findIndex(w =>
                (nik && w.nik === nik) || w.id === wargaObj.id
            );

            if (existingIdx !== -1) {
                wargaObj.id = dataWarga[existingIdx].id;
                if (!normalizedHubungan && dataWarga[existingIdx].hubunganKK) {
                    wargaObj.hubunganKK = dataWarga[existingIdx].hubunganKK;
                }
                dataWarga[existingIdx] = { ...dataWarga[existingIdx], ...wargaObj };
                updatedCount++;
            } else {
                dataWarga.push(wargaObj);
                importedCount++;
            }
        });

        saveState();
        renderWargaTable();
        renderDashboardStats();
        renderKKList();
        populateDropdowns();
        updateCharts();
        if (typeof showToast === 'function') {
            showToast(`Import selesai: ${importedCount} baru, ${updatedCount} diperbarui.`);
        }
    };
    reader.readAsText(file, 'UTF-8');
}
