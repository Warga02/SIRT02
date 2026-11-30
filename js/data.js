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
        name: 'Pak Budi Santoso', 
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
        name: 'Ibu Ratna Pertiwi', 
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
        name: 'Bpk. Hendra Gunawan', 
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
        name: 'Abdi Bagus Wijaya', 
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

const initialWarga = [
    { id: 1, nik: '3171011205880001', kk: '3171010101150001', nama: 'Abdi Bagus Wijaya', ttl: 'Jakarta, 12 Mei 1988', gender: 'Laki-laki', agama: 'Islam', pekerjaan: 'Karyawan Swasta', norumah: 'A-01', statustinggal: 'Tetap', hp: '081234567890', bansos: 'Tidak', goldarah: 'O' },
    { id: 2, nik: '3171014508900002', kk: '3171010101150001', nama: 'Abdul Qodir', ttl: 'Bandung, 15 Agustus 1990', gender: 'Laki-laki', agama: 'Islam', pekerjaan: 'Wiraswasta', norumah: 'A-02', statustinggal: 'Tetap', hp: '081298765432', bansos: 'Ya', goldarah: 'A' },
    { id: 3, nik: '3171012010950003', kk: '3171010202180002', nama: 'Adhi Yulistiyanto', ttl: 'Surabaya, 20 Oktober 1995', gender: 'Laki-laki', agama: 'Kristen', pekerjaan: 'Software Engineer', norumah: 'B-04', statustinggal: 'Kontrak', hp: '085712341234', bansos: 'Tidak', goldarah: 'B' },
    { id: 4, nik: '3171010303000004', kk: '3171010303200003', nama: 'Agus Muryanto', ttl: 'Yogyakarta, 03 Maret 1982', gender: 'Laki-laki', agama: 'Islam', pekerjaan: 'PNS', norumah: 'C-02', statustinggal: 'Tetap', hp: '081311223344', bansos: 'Tidak', goldarah: 'AB' },
    { id: 5, nik: '3171011001750005', kk: '3171010404100004', nama: 'Agus Taraya Wicaksono', ttl: 'Semarang, 10 Januari 1975', gender: 'Laki-laki', agama: 'Islam', pekerjaan: 'Wiraswasta', norumah: 'A-05', statustinggal: 'Tetap', hp: '081809080706', bansos: 'Ya', goldarah: 'O' },
    { id: 6, nik: '3171011001750006', kk: '3171010404100005', nama: 'Agus Tri Cahyo', ttl: 'Solo, 14 Februari 1992', gender: 'Laki-laki', agama: 'Islam', pekerjaan: 'BUMN', norumah: 'B-01', statustinggal: 'Tetap', hp: '081233445566', bansos: 'Tidak', goldarah: 'A' }
];

const initialJurnalKas = [
    {
        id: 'TRX-1',
        tanggal: '2026-01-06',
        keterangan: 'Saldo Desember 2025',
        iuran_17an_masuk: 1225000,
        iuran_17an_keluar: 0,
        kaleng_sosial_masuk: 0,
        kas_sosial_masuk: 3088300,
        kas_sosial_keluar: 0
    }
];

const initialIuranMatrix = [
    { wargaId: 1, jenis: 10, jenisHistory: [{ jenis: 10, startMonthIndex: 0 }], months: { jan: "01", feb: "02", mar: "", apr: "04", mei: "05", jun: "06", jul: "07", agu: "", sep: "", okt: "", nov: "", des: "" } },
    { wargaId: 2, jenis: 10, jenisHistory: [{ jenis: 10, startMonthIndex: 0 }], months: { jan: "01", feb: "05", mar: "", apr: "05", mei: "07", jun: "07", jul: "07", agu: "", sep: "", okt: "", nov: "", des: "" } },
    { wargaId: 3, jenis: 10, jenisHistory: [{ jenis: 10, startMonthIndex: 0 }], months: { jan: "01", feb: "04", mar: "", apr: "04", mei: "05", jun: "06", jul: "07", agu: "", sep: "", okt: "", nov: "", des: "" } },
    { wargaId: 4, jenis: 10, jenisHistory: [{ jenis: 10, startMonthIndex: 0 }], months: { jan: "05", feb: "05", mar: "", apr: "05", mei: "05", jun: "", jul: "", agu: "", sep: "", okt: "", nov: "", des: "" } },
    { wargaId: 5, jenis: 10, jenisHistory: [{ jenis: 10, startMonthIndex: 0 }], months: { jan: "01", feb: "04", mar: "", apr: "04", mei: "05", jun: "06", jul: "07", agu: "", sep: "", okt: "", nov: "", des: "" } },
    { wargaId: 6, jenis: 10, jenisHistory: [{ jenis: 10, startMonthIndex: 0 }], months: { jan: "", feb: "", mar: "", apr: "", mei: "", jun: "", jul: "", agu: "", sep: "", okt: "", nov: "", des: "" } }
];

const initialArisanMatrix = [
    { wargaId: 1, nominal: 5000, months: { jan: "01", feb: "02", mar: "", apr: "", mei: "", jun: "", jul: "", agu: "", sep: "", okt: "", nov: "", des: "" } },
    { wargaId: 2, nominal: 5000, months: { jan: "01", feb: "02", mar: "", apr: "", mei: "", jun: "", jul: "", agu: "", sep: "", okt: "", nov: "", des: "" } },
    { wargaId: 5, nominal: 5000, months: { jan: "01", feb: "", mar: "", apr: "", mei: "", jun: "", jul: "", agu: "", sep: "", okt: "", nov: "", des: "" } }
];

const initialPengaduan = [
    { id: 1, pelapor: 'Adhi Yulistiyanto', subjek: 'Lampu Jalan Blok B Padam', isi: 'Lampu penerangan jalan utama dekat rumah B-04 sudah padam sejak dua hari lalu. Mohon perbaikan.', status: 'Proses', tanggal: '21 Okt 2026' },
    { id: 2, pelapor: 'Abdi Bagus Wijaya', subjek: 'Usulan Penambahan Tempat Sampah', isi: 'Mohon disediakan tempat sampah pilah di lapangan olahraga RT.', status: 'Selesai', tanggal: '18 Okt 2026' }
];

let dataUsers = JSON.parse(localStorage.getItem('rt_users')) || initialUsers;
let currentUser = JSON.parse(localStorage.getItem('rt_current_user')) || null;

let dataWarga = JSON.parse(localStorage.getItem('rt_warga')) || initialWarga;
let jurnalKas = JSON.parse(localStorage.getItem('rt_jurnal_kas')) || initialJurnalKas;
let dataIuranMatrix = JSON.parse(localStorage.getItem('rt_iuran_matrix')) || initialIuranMatrix;
let dataArisanMatrix = JSON.parse(localStorage.getItem('rt_arisan_matrix')) || initialArisanMatrix;
let dataPengaduan = JSON.parse(localStorage.getItem('rt_pengaduan')) || initialPengaduan;
const initialInformasi = [
    {
        id: Date.now() - 86400000 * 2,
        judul: 'Jadwal Kerja Bakti Lingkungan RT 02',
        kategori: 'Pengumuman',
        isi: 'Diberitahukan kepada seluruh warga RT 02 agar dapat berpartisipasi dalam kerja bakti kebersihan saluran air pada hari Minggu pukul 07.00 WIB.',
        foto: '',
        penulis: 'Pak Budi Santoso',
        tanggal: new Date(Date.now() - 86400000 * 2).toISOString().slice(0, 10),
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString()
    }
];
let dataInformasi = JSON.parse(localStorage.getItem('rt_informasi')) || initialInformasi;
const initialSuratArchive = [];
let dataSuratArchive = JSON.parse(localStorage.getItem('rt_surat_archive')) || initialSuratArchive;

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
    localStorage.setItem('rt_current_user', JSON.stringify(currentUser));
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
