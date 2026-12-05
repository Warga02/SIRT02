const initialUsers = [
    { 
        id: 1, 
        username: 'admin', 
        name: 'Super Admin', 
        role: 'admin', 
        password: '123',
        pagePermissions: {
            dashboard: { write: true, read: true, hidden: false },
            warga: { write: true, read: true, hidden: false },
            kk: { write: true, read: true, hidden: false },
            surat: { write: true, read: true, hidden: false },
            kas: { write: true, read: true, hidden: false },
            iuran: { write: true, read: true, hidden: false },
            arisan: { write: true, read: true, hidden: false },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: true, read: true, hidden: false },
            kegiatan: { write: true, read: true, hidden: false },
            'laporan-kas': { write: true, read: true, hidden: false },
            pengaturan: { write: true, read: true, hidden: false }
        }
    },
    { 
        id: 2, 
        username: 'ketua', 
        name: 'Ketua', 
        role: 'ketua', 
        password: '123',
        pagePermissions: {
            dashboard: { write: true, read: true, hidden: false },
            warga: { write: true, read: true, hidden: false },
            kk: { write: true, read: true, hidden: false },
            surat: { write: true, read: true, hidden: false },
            kas: { write: false, read: true, hidden: false },
            iuran: { write: false, read: true, hidden: false },
            arisan: { write: false, read: true, hidden: false },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: true, read: true, hidden: false },
            kegiatan: { write: true, read: true, hidden: false },
            'laporan-kas': { write: false, read: true, hidden: false },
            pengaturan: { write: false, read: false, hidden: true }
        }
    },
    { 
        id: 3, 
        username: 'bendahara', 
        name: 'Bendahara', 
        role: 'bendahara', 
        password: '123',
        pagePermissions: {
            dashboard: { write: true, read: true, hidden: false },
            warga: { write: true, read: true, hidden: false },
            kk: { write: false, read: true, hidden: false },
            surat: { write: false, read: false, hidden: true },
            kas: { write: true, read: true, hidden: false },
            iuran: { write: true, read: true, hidden: false },
            arisan: { write: true, read: true, hidden: false },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: true, read: true, hidden: false },
            kegiatan: { write: true, read: true, hidden: false },
            'laporan-kas': { write: true, read: true, hidden: false },
            pengaturan: { write: false, read: false, hidden: true }
        }
    },
    { 
        id: 4, 
        username: 'sekretaris', 
        name: 'Sekretaris', 
        role: 'sekretaris', 
        password: '123',
        pagePermissions: {
            dashboard: { write: false, read: true, hidden: false },
            warga: { write: true, read: true, hidden: false },
            kk: { write: true, read: true, hidden: false },
            surat: { write: true, read: true, hidden: false },
            kas: { write: false, read: true, hidden: false },
            iuran: { write: false, read: true, hidden: false },
            arisan: { write: false, read: true, hidden: false },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: true, read: true, hidden: false },
            kegiatan: { write: true, read: true, hidden: false },
            'laporan-kas': { write: false, read: true, hidden: false },
            pengaturan: { write: false, read: false, hidden: true }
        }
    },
    { 
        id: 5, 
        username: 'warga', 
        name: 'Warga', 
        role: 'warga', 
        password: '123', 
        wargaId: 1,
        pagePermissions: {
            dashboard: { write: false, read: true, hidden: false },
            warga: { write: false, read: true, hidden: false },
            kk: { write: false, read: false, hidden: true },
            surat: { write: false, read: true, hidden: false },
            kas: { write: false, read: false, hidden: true },
            iuran: { write: false, read: false, hidden: true },
            arisan: { write: false, read: false, hidden: true },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: false, read: true, hidden: false },
            kegiatan: { write: false, read: true, hidden: false },
            'laporan-kas': { write: false, read: true, hidden: false },
            pengaturan: { write: false, read: false, hidden: true }
        }
    }
];

const initialWarga = [];

const initialJurnalKas = [];

const initialIuranMatrix = [];

const initialArisanMatrix = [];

const initialPengaduan = [];

const initialInformasi = [];

function _readStoredJson(key, fallbackVal) {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallbackVal;
    try {
        const parsed = JSON.parse(raw);
        return parsed !== null ? parsed : fallbackVal;
    } catch (e) {
        return fallbackVal;
    }
}

let dataUsers = _readStoredJson('rt_users', initialUsers);
function _readSessionUser() {
    try {
        localStorage.removeItem('rt_current_user');
        const raw = sessionStorage.getItem('rt_current_user');
        return raw ? JSON.parse(raw) : null;
    } catch (e) {
        return null;
    }
}
let currentUser = _readSessionUser();

let dataWarga = _readStoredJson('rt_warga', initialWarga);
let jurnalKas = _readStoredJson('rt_jurnal_kas', initialJurnalKas);
let dataIuranMatrix = _readStoredJson('rt_iuran_matrix', initialIuranMatrix);
let dataArisanMatrix = _readStoredJson('rt_arisan_matrix', initialArisanMatrix);
let dataPengaduan = _readStoredJson('rt_pengaduan', initialPengaduan);
let dataInformasi = _readStoredJson('rt_informasi', initialInformasi);
const initialSuratArchive = [];
let dataSuratArchive = _readStoredJson('rt_surat_archive', initialSuratArchive);

let unmaskedNiks = {};
let viewMode = 'table';
const bulanList = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];

const mapAngkaBulan = {
    '1': 'jan', '01': 'jan',
    '2': 'feb', '02': 'feb',
    '3': 'mar', '03': 'mar',
    '4': 'apr', '04': 'apr',
    '5': 'mei', '05': 'mei',
    '6': 'jun', '06': 'jun',
    '7': 'jul', '07': 'jul',
    '8': 'agu', '08': 'agu',
    '9': 'sep', '09': 'sep',
    '10': 'okt',
    '11': 'nov',
    '12': 'des'
};

function saveState() {
    localStorage.setItem('rt_users', JSON.stringify(dataUsers));
    localStorage.removeItem('rt_current_user');
    if (currentUser) {
        sessionStorage.setItem('rt_current_user', JSON.stringify(currentUser));
    } else {
        sessionStorage.removeItem('rt_current_user');
    }
    localStorage.setItem('rt_warga', JSON.stringify(dataWarga));
    localStorage.setItem('rt_jurnal_kas', JSON.stringify(jurnalKas));
    localStorage.setItem('rt_iuran_matrix', JSON.stringify(dataIuranMatrix));
    localStorage.setItem('rt_arisan_matrix', JSON.stringify(dataArisanMatrix));
    localStorage.setItem('rt_pengaduan', JSON.stringify(dataPengaduan));
    localStorage.setItem('rt_informasi', JSON.stringify(dataInformasi));
    localStorage.setItem('rt_surat_archive', JSON.stringify(dataSuratArchive));
    if (typeof pushToSupabase === 'function') {
        pushToSupabase();
    }
}

function getDefaultPermissionsForRole(role) {
    if (role === 'admin') {
        return {
            dashboard: { write: true, read: true, hidden: false },
            warga: { write: true, read: true, hidden: false },
            kk: { write: true, read: true, hidden: false },
            surat: { write: true, read: true, hidden: false },
            kas: { write: true, read: true, hidden: false },
            iuran: { write: true, read: true, hidden: false },
            arisan: { write: true, read: true, hidden: false },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: true, read: true, hidden: false },
            kegiatan: { write: true, read: true, hidden: false },
            'laporan-kas': { write: true, read: true, hidden: false },
            pengaturan: { write: true, read: true, hidden: false }
        };
    } else if (role === 'ketua') {
        return {
            dashboard: { write: true, read: true, hidden: false },
            warga: { write: true, read: true, hidden: false },
            kk: { write: true, read: true, hidden: false },
            surat: { write: true, read: true, hidden: false },
            kas: { write: false, read: true, hidden: false },
            iuran: { write: false, read: true, hidden: false },
            arisan: { write: false, read: true, hidden: false },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: true, read: true, hidden: false },
            kegiatan: { write: true, read: true, hidden: false },
            'laporan-kas': { write: false, read: true, hidden: false },
            pengaturan: { write: false, read: false, hidden: true }
        };
    } else if (role === 'bendahara') {
        return {
            dashboard: { write: true, read: true, hidden: false },
            warga: { write: true, read: true, hidden: false },
            kk: { write: false, read: true, hidden: false },
            surat: { write: false, read: false, hidden: true },
            kas: { write: true, read: true, hidden: false },
            iuran: { write: true, read: true, hidden: false },
            arisan: { write: true, read: true, hidden: false },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: true, read: true, hidden: false },
            kegiatan: { write: true, read: true, hidden: false },
            'laporan-kas': { write: false, read: true, hidden: false },
            pengaturan: { write: false, read: false, hidden: true }
        };
    } else if (role === 'sekretaris') {
        return {
            dashboard: { write: false, read: true, hidden: false },
            warga: { write: true, read: true, hidden: false },
            kk: { write: true, read: true, hidden: false },
            surat: { write: true, read: true, hidden: false },
            kas: { write: false, read: true, hidden: false },
            iuran: { write: false, read: true, hidden: false },
            arisan: { write: false, read: true, hidden: false },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: true, read: true, hidden: false },
            kegiatan: { write: true, read: true, hidden: false },
            'laporan-kas': { write: false, read: true, hidden: false },
            pengaturan: { write: false, read: false, hidden: true }
        };
    } else {role === 'warga') {
        return {
            dashboard: { write: false, read: true, hidden: false },
            warga: { write: false, read: true, hidden: false },
            kk: { write: false, read: false, hidden: true },
            surat: { write: false, read: true, hidden: false },
            kas: { write: false, read: false, hidden: true },
            iuran: { write: false, read: false, hidden: true },
            arisan: { write: false, read: false, hidden: true },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: false, read: true, hidden: false },
            kegiatan: { write: false, read: true, hidden: false },
            'laporan-kas': { write: false, read: true, hidden: false },
            pengaturan: { write: false, read: false, hidden: true }
        };
    } else {
        return {
            dashboard: { write: false, read: true, hidden: false },
            warga: { write: false, read: true, hidden: false },
            kk: { write: false, read: false, hidden: true },
            surat: { write: false, read: true, hidden: false },
            kas: { write: false, read: false, hidden: true },
            iuran: { write: false, read: false, hidden: true },
            arisan: { write: false, read: false, hidden: true },
            pengaduan: { write: true, read: true, hidden: false },
            informasi: { write: false, read: true, hidden: false },
            kegiatan: { write: false, read: true, hidden: false },
            'laporan-kas': { write: false, read: true, hidden: false },
            pengaturan: { write: false, read: false, hidden: true }
        };
    }
}

// General Settings
let appSettings = JSON.parse(localStorage.getItem('rt_app_settings')) || {
    wilayah: 'RT 02 / RW 02 Kelurahan Jati Kulon',
    ketuaRT: 'Budi Santoso'
};

function applyAppSettings() {
    let namaKetuaRT = 'Budi Santoso';
    if (typeof dataUsers !== 'undefined' && Array.isArray(dataUsers)) {
        const userKetua = dataUsers.find(u => u.role === 'ketua');
        if (userKetua) {
            namaKetuaRT = userKetua.name;
        }
    }

    const savedSettings = JSON.parse(localStorage.getItem('rt_app_settings')) || {};
    const wilayah = savedSettings.wilayah || 'RT 02 / RW 02 Kelurahan Jati Kulon';
    const nomorRT = savedSettings.nomorRT || 'RT 02';

    const wInput = document.getElementById('setting-wilayah');
    const rtInput = document.getElementById('setting-rt');
    const kInput = document.getElementById('setting-ketua');
    
    if (wInput) wInput.value = wilayah;
    if (rtInput) rtInput.value = nomorRT;
    if (kInput) kInput.value = namaKetuaRT;

    document.querySelectorAll('.text-ketua-rt').forEach(el => {
        el.innerText = namaKetuaRT;
    });

    document.querySelectorAll('.text-wilayah-rt').forEach(el => {
        el.innerText = wilayah;
    });

    document.querySelectorAll('.text-nomor-rt').forEach(el => {
        el.innerText = nomorRT;
    });
}
