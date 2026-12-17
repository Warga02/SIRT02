// js/supabase-client.js
const SUPABASE_CONFIG = {
    url: 'https://fglbeigwqapprmlqxcye.supabase.co',
    anonKey: 'sb_publishable_cjcpatv9bc3IMmLCZSb8dg_VAnaEoPN',
    enabled: true // Ubah menjadi true setelah URL, Anon Key, dan RLS di Supabase siap
};

let supabaseClient = null;
let _supabasePushTimer = null;

function initSupabaseClient() {
    if (!SUPABASE_CONFIG.enabled) return null;
    if (!window.supabase || !window.supabase.createClient) return null;
    if (!SUPABASE_CONFIG.url || SUPABASE_CONFIG.url.includes('YOUR-PROJECT-REF')) return null;

    if (!supabaseClient) {
        supabaseClient = window.supabase.createClient(
            SUPABASE_CONFIG.url,
            SUPABASE_CONFIG.anonKey
        );
    }
    return supabaseClient;
}

async function pullFromSupabase() {
    const client = initSupabaseClient();
    if (!client) return;

    try {
        const [
            wargaRes, kasRes, aduRes, infoRes, suratRes,
            iuranRes, arisanRes, kegRes, settingsRes, usersRes, auditRes
        ] = await Promise.all([
            client.from('warga').select('*').order('id', { ascending: true }),
            client.from('jurnal_kas').select('*').order('tanggal', { ascending: true }),
            client.from('pengaduan').select('*').order('id', { ascending: false }),
            client.from('informasi').select('*').order('id', { ascending: false }),
            client.from('surat_arsip').select('*').order('created_at', { ascending: false }),
            client.from('iuran_bulanan').select('*').order('id', { ascending: true }),
            client.from('arisan_bulanan').select('*').order('id', { ascending: true }),
            client.from('kegiatan_laporan').select('*').order('tanggal', { ascending: true }),
            client.from('app_settings').select('*'),
            client.from('users').select('*').order('id', { ascending: true }),
            client.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200)
        ]);

        if (Array.isArray(wargaRes.data) && wargaRes.data.length) {
            dataWarga = wargaRes.data.map(r => ({
                id: r.id,
                nik: r.nik,
                kk: r.no_kk,
                nama: r.nama,
                ttl: r.ttl || '',
                gender: r.gender || '',
                agama: r.agama || '',
                pekerjaan: r.pekerjaan || '',
                norumah: r.no_rumah || '',
                statustinggal: r.status_tinggal || 'Tetap',
                hp: r.no_hp || '',
                bansos: r.bansos || 'Tidak',
                goldarah: r.gol_darah || ''
            }));
            localStorage.setItem('rt_warga', JSON.stringify(dataWarga));
        }

        if (Array.isArray(kasRes.data) && kasRes.data.length) {
            jurnalKas = kasRes.data.map(r => ({
                id: r.id,
                tanggal: r.tanggal,
                keterangan: r.keterangan,
                iuran_17an_masuk: Number(r.iuran_17an_masuk) || 0,
                iuran_17an_keluar: Number(r.iuran_17an_keluar) || 0,
                kaleng_sosial_masuk: Number(r.kaleng_sosial_masuk) || 0,
                kas_sosial_masuk: Number(r.kas_sosial_masuk) || 0,
                kas_sosial_keluar: Number(r.kas_sosial_keluar) || 0,
                status: r.status || 'approved'
            }));
            localStorage.setItem('rt_jurnal_kas', JSON.stringify(jurnalKas));
        }

        if (Array.isArray(aduRes.data)) {
            dataPengaduan = aduRes.data.map(r => ({
                id: r.id,
                pelapor: r.pelapor,
                subjek: r.subjek,
                isi: r.isi,
                foto: r.foto_url || '',
                status: r.status || 'Menunggu',
                tanggapan: r.tanggapan || '',
                tanggal: r.tanggal_label || ''
            }));
            localStorage.setItem('rt_pengaduan', JSON.stringify(dataPengaduan));
        }

        if (Array.isArray(infoRes.data)) {
            dataInformasi = infoRes.data.map(r => ({
                id: r.id,
                judul: r.judul,
                kategori: r.kategori || 'Pengumuman',
                isi: r.isi,
                foto: r.foto_url || '',
                penulis: r.penulis || '',
                tanggal: r.tanggal || ''
            }));
            localStorage.setItem('rt_informasi', JSON.stringify(dataInformasi));
        }

        if (Array.isArray(suratRes.data)) {
            dataSuratArchive = suratRes.data.map(r => ({
                id: r.id,
                nomor: r.nomor_surat,
                jenis: r.jenis_surat,
                wargaId: r.warga_id,
                wargaNama: r.warga_nama,
                norumah: r.no_rumah || '-',
                catatan: r.catatan || '-',
                tanggal: r.tanggal_terbit || '',
                petugas: r.petugas || ''
            }));
            localStorage.setItem('rt_surat_archive', JSON.stringify(dataSuratArchive));
        }

        if (auditRes && !auditRes.error && Array.isArray(auditRes.data)) {
            const pulledLogs = auditRes.data.map(r => ({
                id: Number(r.id),
                timestamp: r.timestamp_label || '',
                actor: r.actor || 'Sistem',
                action: r.action || 'Aktivitas',
                detail: r.detail || ''
            }));
            if (typeof systemActivityLogs !== 'undefined') {
                systemActivityLogs = pulledLogs;
            }
            window.systemActivityLogs = pulledLogs;
            localStorage.setItem('rt_activity_logs', JSON.stringify(pulledLogs));
            if (typeof renderActivityLogsPanel === 'function') {
                renderActivityLogsPanel();
            }
        }

        if (Array.isArray(iuranRes.data) && iuranRes.data.length) {
            const byYear = {};
            iuranRes.data.forEach(r => {
                const yr = String(r.tahun || '2026');
                if (!byYear[yr]) byYear[yr] = {};
                if (!byYear[yr][r.warga_id]) {
                    byYear[yr][r.warga_id] = {
                        wargaId: r.warga_id,
                        jenis: Number(r.jenis_nominal) || 10,
                        jenisHistory: [{ jenis: Number(r.jenis_nominal) || 10, startMonthIndex: 0 }],
                        months: { jan: '', feb: '', mar: '', apr: '', mei: '', jun: '', jul: '', agu: '', sep: '', okt: '', nov: '', des: '' }
                    };
                }
                if (r.bulan_key) {
                    byYear[yr][r.warga_id].months[r.bulan_key] = r.tanggal_bayar || '';
                }
            });
            Object.keys(byYear).forEach(yr => {
                const arr = Object.values(byYear[yr]);
                localStorage.setItem(`rt_iuran_matrix_${yr}`, JSON.stringify(arr));
                if (yr === '2026') {
                    dataIuranMatrix = arr;
                    localStorage.setItem('rt_iuran_matrix', JSON.stringify(arr));
                }
            });
        }

        if (Array.isArray(arisanRes.data) && arisanRes.data.length) {
            const byYear = {};
            arisanRes.data.forEach(r => {
                const yr = String(r.tahun || '2026');
                if (!byYear[yr]) byYear[yr] = {};
                if (!byYear[yr][r.warga_id]) {
                    byYear[yr][r.warga_id] = {
                        wargaId: r.warga_id,
                        nominal: Number(r.nominal) || 5000,
                        months: { jan: '', feb: '', mar: '', apr: '', mei: '', jun: '', jul: '', agu: '', sep: '', okt: '', nov: '', des: '' }
                    };
                }
                if (r.bulan_key) {
                    byYear[yr][r.warga_id].months[r.bulan_key] = r.tanggal_setor || '';
                }
            });
            Object.keys(byYear).forEach(yr => {
                const arr = Object.values(byYear[yr]);
                localStorage.setItem(`rt_arisan_matrix_${yr}`, JSON.stringify(arr));
                if (yr === '2026') {
                    dataArisanMatrix = arr;
                    localStorage.setItem('rt_arisan_matrix', JSON.stringify(arr));
                }
            });
        }

        if (Array.isArray(kegRes.data) && kegRes.data.length) {
            const kegMap = {};
            kegRes.data.forEach(r => {
                const key = r.periode_key || '17an';
                if (!kegMap[key]) kegMap[key] = [];
                const isIn = Number(r.pemasukan) > 0;
                kegMap[key].push({
                    id: r.id,
                    tgl: r.tanggal,
                    nama: r.judul_kegiatan,
                    ket: r.catatan || '',
                    jenis: isIn ? 'pemasukan' : 'pengeluaran',
                    jumlah: isIn ? Number(r.pemasukan) : Number(r.pengeluaran),
                    status: (r.approval_status || 'approved').toLowerCase()
                });
            });
            localStorage.setItem('rt_kegiatan_data', JSON.stringify(kegMap));
        }

        if (Array.isArray(settingsRes.data) && settingsRes.data.length) {
            settingsRes.data.forEach(row => {
                if (row.setting_key && row.setting_value_json !== null) {
                    localStorage.setItem(row.setting_key, JSON.stringify(row.setting_value_json));
                    if (row.setting_key === 'rt_app_settings' && typeof appSettings !== 'undefined') {
                        Object.assign(appSettings, row.setting_value_json);
                    }
                }
            });
        }

        if (Array.isArray(usersRes.data) && usersRes.data.length) {
            dataUsers = usersRes.data.map(u => ({
                id: u.id,
                username: u.username,
                name: u.name,
                role: u.role,
                password: u.password_hash,
                wargaId: u.warga_id || undefined,
                pagePermissions: u.page_permissions_json || (typeof getDefaultPermissionsForRole === 'function' ? getDefaultPermissionsForRole(u.role) : {})
            }));
            localStorage.setItem('rt_users', JSON.stringify(dataUsers));
        }
    } catch (err) {
        console.warn('Sinkronisasi awal Supabase gagal, menggunakan cache lokal:', err);
    }
}


async function deleteRecordFromSupabase(tableName, idValue) {
    const client = initSupabaseClient();
    if (!client || idValue === undefined || idValue === null || idValue === '') return false;
    try {
        const numericId = Number(idValue);
        const filterVal = (!Number.isNaN(numericId) && String(numericId) === String(idValue)) ? numericId : idValue;
        const { error } = await client
            .from(tableName)
            .delete()
            .eq('id', filterVal);
        if (error) {
            console.warn(`Gagal menghapus record ${filterVal} dari tabel ${tableName} di Supabase:`, error);
            return false;
        }
        return true;
    } catch (err) {
        console.warn(`Terjadi kesalahan saat menghapus record dari ${tableName} di Supabase:`, err);
        return false;
    }
}

function pushToSupabase() {
    if (_supabasePushTimer) clearTimeout(_supabasePushTimer);
    _supabasePushTimer = setTimeout(() => {
        executePushToSupabase();
    }, 400);
}

async function executePushToSupabase() {
    const client = initSupabaseClient();
    if (!client) return;

    try {
        if (Array.isArray(dataWarga) && dataWarga.length) {
            const payloadWarga = dataWarga.map(w => ({
                id: w.id,
                nik: w.nik,
                no_kk: w.kk,
                nama: w.nama,
                ttl: w.ttl || null,
                gender: w.gender || null,
                agama: w.agama || null,
                pekerjaan: w.pekerjaan || null,
                no_rumah: w.norumah || null,
                status_tinggal: w.statustinggal || 'Tetap',
                no_hp: w.hp || null,
                bansos: w.bansos || 'Tidak',
                gol_darah: w.goldarah || null
            }));
            await client.from('warga').upsert(payloadWarga, { onConflict: 'id' });
        }

        if (Array.isArray(jurnalKas) && jurnalKas.length) {
            const payloadKas = jurnalKas.map(k => ({
                id: String(k.id),
                tanggal: k.tanggal,
                keterangan: k.keterangan || '-',
                iuran_17an_masuk: Number(k.iuran_17an_masuk) || 0,
                iuran_17an_keluar: Number(k.iuran_17an_keluar) || 0,
                kaleng_sosial_masuk: Number(k.kaleng_sosial_masuk) || 0,
                kas_sosial_masuk: Number(k.kas_sosial_masuk) || 0,
                kas_sosial_keluar: Number(k.kas_sosial_keluar) || 0,
                status: k.status || 'approved'
            }));
            await client.from('jurnal_kas').upsert(payloadKas, { onConflict: 'id' });
        }

        if (Array.isArray(dataSuratArchive) && dataSuratArchive.length) {
            const payloadSurat = dataSuratArchive.map(s => ({
                id: String(s.id),
                nomor_surat: s.nomor,
                jenis_surat: s.jenis,
                warga_id: s.wargaId || null,
                warga_nama: s.wargaNama,
                no_rumah: s.norumah || null,
                catatan: s.catatan || null,
                tanggal_terbit: s.tanggal || null,
                petugas: s.petugas || null
            }));
            await client.from('surat_arsip').upsert(payloadSurat, { onConflict: 'id' });
        }

        const logsToSync = (typeof systemActivityLogs !== 'undefined' && Array.isArray(systemActivityLogs))
            ? systemActivityLogs
            : (Array.isArray(window.systemActivityLogs) ? window.systemActivityLogs : []);
        if (logsToSync.length) {
            const payloadLogs = logsToSync.slice(0, 200).map(l => ({
                id: Number(l.id),
                timestamp_label: String(l.timestamp || ''),
                actor: String(l.actor || 'Sistem'),
                action: String(l.action || 'Aktivitas'),
                detail: String(l.detail || '')
            }));
            const { error: auditErr } = await client.from('audit_logs').upsert(payloadLogs, { onConflict: 'id' });
            if (auditErr) {
                console.warn('Sinkronisasi audit_logs ke Supabase tertunda/gagal:', auditErr.message || auditErr);
            }
        }

        if (Array.isArray(dataPengaduan) && dataPengaduan.length) {
            const payloadAduan = dataPengaduan.map(p => ({
                id: Number(p.id),
                pelapor: p.pelapor || 'Warga',
                subjek: p.subjek || '-',
                isi: p.isi || '-',
                foto_url: p.foto || null,
                status: p.status || 'Menunggu',
                tanggapan: p.tanggapan || null,
                tanggal_label: p.tanggal || null
            }));
            await client.from('pengaduan').upsert(payloadAduan, { onConflict: 'id' });
        }

        if (Array.isArray(dataInformasi) && dataInformasi.length) {
            const payloadInfo = dataInformasi.map(inf => ({
                id: Number(inf.id),
                judul: inf.judul || '-',
                kategori: inf.kategori || 'Pengumuman',
                isi: inf.isi || '-',
                foto_url: inf.foto || null,
                penulis: inf.penulis || null,
                tanggal: inf.tanggal || null
            }));
            await client.from('informasi').upsert(payloadInfo, { onConflict: 'id' });
        }

        const bulanKeys = ['jan', 'feb', 'mar', 'apr', 'mei', 'jun', 'jul', 'agu', 'sep', 'okt', 'nov', 'des'];
        const payloadIuran = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('rt_iuran_matrix_')) {
                const yr = Number(k.replace('rt_iuran_matrix_', '')) || 2026;
                const rows = JSON.parse(localStorage.getItem(k) || '[]');
                rows.forEach(row => {
                    bulanKeys.forEach(b => {
                        payloadIuran.push({
                            tahun: yr,
                            warga_id: Number(row.wargaId),
                            jenis_nominal: Number(row.jenis) || 10,
                            bulan_key: b,
                            tanggal_bayar: (row.months && row.months[b]) ? String(row.months[b]) : ''
                        });
                    });
                });
            }
        }
        if (payloadIuran.length) {
            await client.from('iuran_bulanan').upsert(payloadIuran, { onConflict: 'tahun,warga_id,bulan_key' });
        }

        const payloadArisan = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('rt_arisan_matrix_')) {
                const yr = Number(k.replace('rt_arisan_matrix_', '')) || 2026;
                const rows = JSON.parse(localStorage.getItem(k) || '[]');
                rows.forEach(row => {
                    bulanKeys.forEach(b => {
                        payloadArisan.push({
                            tahun: yr,
                            warga_id: Number(row.wargaId),
                            nominal: Number(row.nominal) || 5000,
                            bulan_key: b,
                            tanggal_setor: (row.months && row.months[b]) ? String(row.months[b]) : ''
                        });
                    });
                });
            }
        }
        if (payloadArisan.length) {
            await client.from('arisan_bulanan').upsert(payloadArisan, { onConflict: 'tahun,warga_id,bulan_key' });
        }

        const kegMap = JSON.parse(localStorage.getItem('rt_kegiatan_data') || '{}');
        const payloadKegiatan = [];
        Object.keys(kegMap).forEach(periodeKey => {
            (kegMap[periodeKey] || []).forEach((item, idx) => {
                const isIn = item.jenis === 'pemasukan';
                payloadKegiatan.push({
                    id: String(item.id || `${periodeKey}_${idx}_${item.tgl || '0'}`),
                    periode_key: periodeKey,
                    tanggal: item.tgl || new Date().toISOString().slice(0, 10),
                    judul_kegiatan: item.nama || '-',
                    kategori: item.jenis || 'pengeluaran',
                    pemasukan: isIn ? Number(item.jumlah) || 0 : 0,
                    pengeluaran: !isIn ? Number(item.jumlah) || 0 : 0,
                    catatan: item.ket || null,
                    approval_status: (item.status || 'approved').toUpperCase()
                });
            });
        });
        if (payloadKegiatan.length) {
            await client.from('kegiatan_laporan').upsert(payloadKegiatan, { onConflict: 'id' });
        }

        const settingsBatch = [];
        ['rt_app_settings', 'rt_acara_list', 'rt_acara_panitia'].forEach(sKey => {
            const raw = localStorage.getItem(sKey);
            if (raw) {
                settingsBatch.push({
                    setting_key: sKey,
                    setting_value_json: JSON.parse(raw)
                });
            }
        });
        if (settingsBatch.length) {
            await client.from('app_settings').upsert(settingsBatch, { onConflict: 'setting_key' });
        }

        if (Array.isArray(dataUsers) && dataUsers.length) {
            const payloadUsers = dataUsers.map(u => ({
                id: Number(u.id),
                username: u.username,
                name: u.name,
                role: u.role,
                password_hash: u.password || '123',
                warga_id: u.wargaId ? Number(u.wargaId) : null,
                page_permissions_json: u.pagePermissions || {}
            }));
            await client.from('users').upsert(payloadUsers, { onConflict: 'id' });
        }
    } catch (err) {
        console.warn('Gagal mengirim perubahan ke Supabase:', err);
    }
}

const SUPABASE_MEDIA_BUCKET = 'rt-uploads';

async function _compressImageFileToBlob(file, maxDim = 900, quality = 0.8) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = function(e) {
            const rawUrl = e.target && e.target.result ? e.target.result : '';
            if (!rawUrl) {
                resolve({ blob: file, dataUrl: '', ext: 'jpg', mime: file.type || 'image/jpeg' });
                return;
            }
            const img = new Image();
            img.onload = function() {
                let width = img.width;
                let height = img.height;
                if (width > maxDim || height > maxDim) {
                    if (width > height) {
                        height = Math.round((height * maxDim) / width);
                        width = maxDim;
                    } else {
                        width = Math.round((width * maxDim) / height);
                        height = maxDim;
                    }
                }
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    resolve({ blob: file, dataUrl: rawUrl, ext: 'jpg', mime: file.type || 'image/jpeg' });
                    return;
                }
                ctx.drawImage(img, 0, 0, width, height);
                const dataUrl = canvas.toDataURL('image/jpeg', quality);
                canvas.toBlob((blob) => {
                    resolve({
                        blob: blob || file,
                        dataUrl,
                        ext: 'jpg',
                        mime: 'image/jpeg'
                    });
                }, 'image/jpeg', quality);
            };
            img.onerror = function() {
                resolve({ blob: file, dataUrl: rawUrl, ext: 'jpg', mime: file.type || 'image/jpeg' });
            };
            img.src = rawUrl;
        };
        reader.onerror = function() {
            resolve({ blob: file, dataUrl: '', ext: 'jpg', mime: file.type || 'image/jpeg' });
        };
        reader.readAsDataURL(file);
    });
}

async function uploadImageToSupabaseStorage(file, folderName = 'uploads') {
    const compressed = await _compressImageFileToBlob(file, 900, 0.8);
    if (typeof initSupabaseClient !== 'function') {
        return { url: compressed.dataUrl, viaStorage: false, reason: 'Supabase client unavailable' };
    }
    const client = initSupabaseClient();
    if (!client || !client.storage) {
        return { url: compressed.dataUrl, viaStorage: false, reason: 'Supabase storage unavailable' };
    }

    const safeFolder = String(folderName || 'uploads').replace(/[^a-zA-Z0-9_-]/g, '');
    const uniqueName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${compressed.ext}`;
    const objectPath = `${safeFolder}/${uniqueName}`;

    try {
        const { error: uploadError } = await client.storage
            .from(SUPABASE_MEDIA_BUCKET)
            .upload(objectPath, compressed.blob, {
                contentType: compressed.mime,
                cacheControl: '3600',
                upsert: false
            });

        if (uploadError) {
            console.warn(`Upload ke Supabase Storage (${objectPath}) gagal, pakai fallback kompresi lokal:`, uploadError);
            return { url: compressed.dataUrl, viaStorage: false, reason: uploadError.message || 'Upload error' };
        }

        const { data: publicUrlData } = client.storage
            .from(SUPABASE_MEDIA_BUCKET)
            .getPublicUrl(objectPath);

        const publicUrl = publicUrlData && publicUrlData.publicUrl ? publicUrlData.publicUrl : '';
        if (!publicUrl) {
            return { url: compressed.dataUrl, viaStorage: false, reason: 'Public URL empty' };
        }

        return { url: publicUrl, viaStorage: true, path: objectPath };
    } catch (err) {
        console.warn('Terjadi kesalahan saat mengunggah gambar ke Supabase Storage:', err);
        return { url: compressed.dataUrl, viaStorage: false, reason: err.message || 'Exception' };
    }
}


// ==================== PUSH NOTIFICATION & ANDROID BRIDGE ====================
let _rtNotifBaseline = {
    infoMaxId: null,
    pengaduanMaxId: null,
    pendingKasCount: null,
    pendingKegiatanCount: null
};

async function registerAndroidDeviceToken() {
    try {
        if (!window.AndroidNative || typeof window.AndroidNative.getFcmToken !== 'function') return;
        const token = window.AndroidNative.getFcmToken();
        if (!token) return;

        const client = initSupabaseClient();
        if (!client) return;

        const user = (typeof currentUser !== 'undefined' && currentUser) ? currentUser : null;
        await client.from('device_tokens').upsert({
            fcm_token: token,
            user_id: user ? user.id : null,
            username: user ? user.username : 'guest',
            role: user ? user.role : 'warga',
            platform: 'android',
            updated_at: new Date().toISOString()
        }, { onConflict: 'fcm_token' });
    } catch (e) {
        console.warn('Skip registerAndroidDeviceToken:', e.message || e);
    }
}

function checkAndTriggerAndroidAlerts() {
    if (!window.AndroidNative || typeof window.AndroidNative.showNativeNotification !== 'function') return;

    const infoList = Array.isArray(dataInformasi) ? dataInformasi : [];
    const maxInfoId = infoList.reduce((m, item) => Math.max(m, Number(item.id) || 0), 0);
    if (_rtNotifBaseline.infoMaxId === null) {
        _rtNotifBaseline.infoMaxId = maxInfoId;
    } else if (maxInfoId > _rtNotifBaseline.infoMaxId) {
        const newest = infoList.find(item => (Number(item.id) || 0) === maxInfoId);
        _rtNotifBaseline.infoMaxId = maxInfoId;
        window.AndroidNative.showNativeNotification(
            'Info Terbaru RT 02',
            newest ? newest.judul : 'Ada pengumuman/informasi baru.',
            'informasi'
        );
    }

    const aduList = Array.isArray(dataPengaduan) ? dataPengaduan : [];
    const maxAduId = aduList.reduce((m, item) => Math.max(m, Number(item.id) || 0), 0);
    if (_rtNotifBaseline.pengaduanMaxId === null) {
        _rtNotifBaseline.pengaduanMaxId = maxAduId;
    } else if (maxAduId > _rtNotifBaseline.pengaduanMaxId) {
        const newestAdu = aduList.find(item => (Number(item.id) || 0) === maxAduId);
        _rtNotifBaseline.pengaduanMaxId = maxAduId;
        window.AndroidNative.showNativeNotification(
            'Laporan / Pengaduan Baru',
            newestAdu ? `${newestAdu.pelapor}: ${newestAdu.subjek}` : 'Ada laporan baru dari warga.',
            'pengaduan'
        );
    }

    const role = (typeof currentUser !== 'undefined' && currentUser) ? String(currentUser.role || '').toLowerCase() : '';
    if (role === 'ketua' || role === 'admin') {
        const pendingKas = (Array.isArray(jurnalKas) ? jurnalKas : []).filter(t => String(t.status || '').toLowerCase() === 'pending').length;
        if (_rtNotifBaseline.pendingKasCount === null) {
            _rtNotifBaseline.pendingKasCount = pendingKas;
        } else if (pendingKas > _rtNotifBaseline.pendingKasCount) {
            window.AndroidNative.showNativeNotification(
                'Persetujuan Kas Diperlukan',
                `Ada ${pendingKas} transaksi kas menunggu persetujuan Anda.`,
                'keuangan'
            );
        }
        _rtNotifBaseline.pendingKasCount = pendingKas;
    }
}


// ==================== AUTOMATIC BACKUP & GOOGLE DRIVE SYNC SYSTEM (v95) ====================
const RT_AUTOBACKUP_PREFS_KEY = 'rt02_autobackup_config_v1';
const RT_AUTOBACKUP_SNAP_PREFIX = 'rt02_autobackup_snap_';
const RT_AUTOBACKUP_MAX_SNAPS = 7;

let _rtAutoBackupDebounceTimer = null;
let _rtAutoBackupIntervalTimer = null;

function normalizeIntervalHours(rawVal) {
    const parsed = parseFloat(String(rawVal ?? '').replace(',', '.'));
    if (!Number.isFinite(parsed) || parsed <= 0) return 1;
    return Math.min(168, Math.max(1, Math.round(parsed * 10) / 10));
}

function normalizeTargetHour24(rawVal) {
    if (rawVal === null || rawVal === undefined || String(rawVal).trim() === '') return null;
    const num = parseInt(String(rawVal).trim(), 10);
    if (!Number.isFinite(num) || num < 0 || num > 23) return null;
    return num;
}

function getAutoBackupConfig() {
    try {
        const raw = localStorage.getItem(RT_AUTOBACKUP_PREFS_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        let hoursVal = 1;
        if (parsed.intervalHours !== undefined && parsed.intervalHours !== null && parsed.intervalHours !== '') {
            hoursVal = normalizeIntervalHours(parsed.intervalHours);
        } else if (parsed.intervalMinutes !== undefined && parsed.intervalMinutes !== null && parsed.intervalMinutes !== '') {
            hoursVal = normalizeIntervalHours(Number(parsed.intervalMinutes) / 60);
        }
        return {
            enabled: parsed.enabled !== undefined ? Boolean(parsed.enabled) : true,
            autoDownloadFile: Boolean(parsed.autoDownloadFile || false),
            autoSendGdrive: Boolean(parsed.autoSendGdrive || false),
            gdriveWebhookUrl: String(parsed.gdriveWebhookUrl || '').trim(),
            intervalHours: hoursVal,
            scheduledHour24: normalizeTargetHour24(parsed.scheduledHour24),
            lastScheduledHourRunKey: parsed.lastScheduledHourRunKey || null,
            lastBackupAt: parsed.lastBackupAt || null,
            lastGdriveSyncAt: parsed.lastGdriveSyncAt || null,
            lastGdriveStatus: parsed.lastGdriveStatus || '-',
            lastTrigger: parsed.lastTrigger || '-',
            lastItemCount: Number(parsed.lastItemCount) || 0
        };
    } catch (e) {
        return {
            enabled: true,
            autoDownloadFile: false,
            autoSendGdrive: false,
            gdriveWebhookUrl: '',
            intervalHours: 1,
            scheduledHour24: null,
            lastScheduledHourRunKey: null,
            lastBackupAt: null,
            lastGdriveSyncAt: null,
            lastGdriveStatus: '-',
            lastTrigger: '-',
            lastItemCount: 0
        };
    }
}

function saveAutoBackupConfig(cfg) {
    try {
        localStorage.setItem(RT_AUTOBACKUP_PREFS_KEY, JSON.stringify(cfg));
    } catch (e) {}
}

function buildRtBackupPayload(triggerReason = 'auto') {
    const safeGet = (key, fallback) => {
        try {
            const v = localStorage.getItem(key);
            return v ? JSON.parse(v) : fallback;
        } catch (e) {
            return fallback;
        }
    };

    const payload = {
        app: 'sistem-rt-02',
        version: 'v105',
        exportedAt: new Date().toISOString(),
        trigger: triggerReason,
        counts: {
            warga: Array.isArray(typeof dataWarga !== 'undefined' ? dataWarga : null) ? dataWarga.length : 0,
            kas: Array.isArray(typeof jurnalKas !== 'undefined' ? jurnalKas : null) ? jurnalKas.length : 0,
            iuran: Array.isArray(typeof dataIuranMatrix !== 'undefined' ? dataIuranMatrix : null) ? dataIuranMatrix.length : 0,
            arisan: Array.isArray(typeof dataArisanMatrix !== 'undefined' ? dataArisanMatrix : null) ? dataArisanMatrix.length : 0,
            pengaduan: Array.isArray(typeof dataPengaduan !== 'undefined' ? dataPengaduan : null) ? dataPengaduan.length : 0,
            informasi: Array.isArray(typeof dataInformasi !== 'undefined' ? dataInformasi : null) ? dataInformasi.length : 0,
            surat: Array.isArray(typeof dataSuratArchive !== 'undefined' ? dataSuratArchive : null) ? dataSuratArchive.length : 0,
            users: Array.isArray(typeof dataUsers !== 'undefined' ? dataUsers : null) ? dataUsers.length : 0
        },
        datasets: {
            dataWarga: typeof dataWarga !== 'undefined' ? dataWarga : safeGet('rt_data_warga', []),
            jurnalKas: typeof jurnalKas !== 'undefined' ? jurnalKas : safeGet('rt_jurnal_kas', []),
            dataIuranMatrix: typeof dataIuranMatrix !== 'undefined' ? dataIuranMatrix : safeGet('rt_iuran_matrix', []),
            dataArisanMatrix: typeof dataArisanMatrix !== 'undefined' ? dataArisanMatrix : safeGet('rt_arisan_matrix', []),
            dataPengaduan: typeof dataPengaduan !== 'undefined' ? dataPengaduan : safeGet('rt_pengaduan', []),
            dataInformasi: typeof dataInformasi !== 'undefined' ? dataInformasi : safeGet('rt_informasi', []),
            dataSuratArchive: typeof dataSuratArchive !== 'undefined' ? dataSuratArchive : safeGet('rt_surat_arsip', []),
            dataUsers: typeof dataUsers !== 'undefined' ? dataUsers : safeGet('rt_data_users', [])
        }
    };

    payload.totalRecords = Object.values(payload.counts).reduce((sum, n) => sum + (Number(n) || 0), 0);
    return payload;
}

function pruneOldBackupSnapshots() {
    try {
        const keys = [];
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith(RT_AUTOBACKUP_SNAP_PREFIX)) {
                keys.push(k);
            }
        }
        keys.sort();
        while (keys.length > RT_AUTOBACKUP_MAX_SNAPS) {
            const oldest = keys.shift();
            localStorage.removeItem(oldest);
        }
    } catch (e) {}
}

function listRtBackupSnapshots() {
    const list = [];
    try {
        for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith(RT_AUTOBACKUP_SNAP_PREFIX)) {
                try {
                    const obj = JSON.parse(localStorage.getItem(k) || 'null');
                    if (obj && obj.exportedAt) {
                        list.push({
                            key: k,
                            exportedAt: obj.exportedAt,
                            trigger: obj.trigger || 'auto',
                            totalRecords: obj.totalRecords || 0,
                            payload: obj
                        });
                    }
                } catch (e) {}
            }
        }
    } catch (e) {}
    list.sort((a, b) => b.exportedAt.localeCompare(a.exportedAt));
    return list;
}

function downloadBackupJsonFile(payload) {
    try {
        const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
        const filename = `backup-sistem-rt02-${stamp}.json`;
        const jsonStr = JSON.stringify(payload, null, 2);

        if (window.AndroidNative && typeof window.AndroidNative.saveBackupFile === 'function') {
            window.AndroidNative.saveBackupFile(filename, jsonStr);
            return filename;
        }

        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
        return filename;
    } catch (e) {
        return null;
    }
}

async function sendBackupPayloadToGoogleDrive(payload, showFeedback = true) {
    const cfg = getAutoBackupConfig();
    const webhookUrl = String(cfg.gdriveWebhookUrl || '').trim();
    if (!webhookUrl) {
        if (showFeedback && typeof showToast === 'function') {
            showToast('Masukkan URL Web App Google Apps Script terlebih dahulu.', 'error');
        }
        return false;
    }

    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const filename = `backup-sistem-rt02-${stamp}.json`;
    const bodyStr = JSON.stringify({
        filename: filename,
        data: payload
    });

    try {
        // Use text/plain to avoid CORS preflight block on Google Apps Script Web App
        await fetch(webhookUrl, {
            method: 'POST',
            mode: 'no-cors',
            headers: {
                'Content-Type': 'text/plain;charset=utf-8'
            },
            body: bodyStr
        });

        const latestCfg = getAutoBackupConfig();
        latestCfg.lastGdriveSyncAt = new Date().toISOString();
        latestCfg.lastGdriveStatus = `Terkirim (${filename})`;
        saveAutoBackupConfig(latestCfg);

        if (showFeedback && typeof showToast === 'function') {
            showToast(`Backup dikirim ke Google Drive (${filename})`, 'success');
        }
        if (typeof renderAutoBackupStatusUI === 'function') {
            renderAutoBackupStatusUI();
        }
        return true;
    } catch (err) {
        const latestCfg = getAutoBackupConfig();
        latestCfg.lastGdriveStatus = 'Gagal mengirim ke Google Drive';
        saveAutoBackupConfig(latestCfg);

        if (showFeedback && typeof showToast === 'function') {
            showToast('Gagal mengirim backup ke Google Drive. Periksa URL Web App.', 'error');
        }
        if (typeof renderAutoBackupStatusUI === 'function') {
            renderAutoBackupStatusUI();
        }
        return false;
    }
}

async function sendLatestBackupToGoogleDriveNow() {
    const inputEl = document.getElementById('gdrive-webhook-url-input');
    if (inputEl) {
        const cfg = getAutoBackupConfig();
        cfg.gdriveWebhookUrl = inputEl.value.trim();
        saveAutoBackupConfig(cfg);
    }
    const payload = buildRtBackupPayload('manual-gdrive');
    await sendBackupPayloadToGoogleDrive(payload, true);
}

function saveGdriveWebhookFromUI() {
    const inputEl = document.getElementById('gdrive-webhook-url-input');
    if (!inputEl) return;
    const cfg = getAutoBackupConfig();
    cfg.gdriveWebhookUrl = inputEl.value.trim();
    saveAutoBackupConfig(cfg);
    if (typeof showToast === 'function') {
        showToast(cfg.gdriveWebhookUrl ? 'URL Google Drive Web App disimpan.' : 'URL Google Drive dikosongkan.', 'success');
    }
    renderAutoBackupStatusUI();
}

function toggleAutoSendGdrive(checked) {
    const cfg = getAutoBackupConfig();
    cfg.autoSendGdrive = Boolean(checked);
    saveAutoBackupConfig(cfg);
}

function runAutoBackupNow(triggerReason = 'manual', forceDownload = false) {
    const cfg = getAutoBackupConfig();
    if (!cfg.enabled && triggerReason !== 'manual') return null;

    const payload = buildRtBackupPayload(triggerReason);
    const tsCompact = payload.exportedAt.replace(/[:.]/g, '-');
    const snapKey = `${RT_AUTOBACKUP_SNAP_PREFIX}${tsCompact}`;

    try {
        localStorage.setItem(snapKey, JSON.stringify(payload));
        pruneOldBackupSnapshots();
    } catch (e) {
        console.warn('Backup snapshot warning:', e);
    }

    cfg.lastBackupAt = payload.exportedAt;
    cfg.lastTrigger = triggerReason;
    cfg.lastItemCount = payload.totalRecords;
    saveAutoBackupConfig(cfg);

    if (cfg.autoDownloadFile) {
        downloadBackupJsonFile(payload);
    }

    if (cfg.autoSendGdrive && cfg.gdriveWebhookUrl) {
        sendBackupPayloadToGoogleDrive(payload, triggerReason === 'manual');
    }

    if (typeof renderAutoBackupStatusUI === 'function') {
        renderAutoBackupStatusUI();
    }
    return payload;
}

function scheduleAutoBackupDebounced(reason = 'data-change') {
    const cfg = getAutoBackupConfig();
    if (!cfg.enabled) return;
    if (_rtAutoBackupDebounceTimer) {
        clearTimeout(_rtAutoBackupDebounceTimer);
    }
    _rtAutoBackupDebounceTimer = setTimeout(() => {
        runAutoBackupNow(reason, false);
    }, 2500);
}

function restoreBackupSnapshotByKey(snapKey) {
    try {
        const raw = localStorage.getItem(snapKey);
        if (!raw) return false;
        const snap = JSON.parse(raw);
        const ds = snap && snap.datasets ? snap.datasets : {};

        if (Array.isArray(ds.dataWarga) && typeof dataWarga !== 'undefined') dataWarga = ds.dataWarga;
        if (Array.isArray(ds.jurnalKas) && typeof jurnalKas !== 'undefined') jurnalKas = ds.jurnalKas;
        if (Array.isArray(ds.dataIuranMatrix) && typeof dataIuranMatrix !== 'undefined') dataIuranMatrix = ds.dataIuranMatrix;
        if (Array.isArray(ds.dataArisanMatrix) && typeof dataArisanMatrix !== 'undefined') dataArisanMatrix = ds.dataArisanMatrix;
        if (Array.isArray(ds.dataPengaduan) && typeof dataPengaduan !== 'undefined') dataPengaduan = ds.dataPengaduan;
        if (Array.isArray(ds.dataInformasi) && typeof dataInformasi !== 'undefined') dataInformasi = ds.dataInformasi;
        if (Array.isArray(ds.dataSuratArchive) && typeof dataSuratArchive !== 'undefined') dataSuratArchive = ds.dataSuratArchive;
        if (Array.isArray(ds.dataUsers) && typeof dataUsers !== 'undefined') dataUsers = ds.dataUsers;

        try {
            if (typeof saveAllData === 'function') saveAllData();
        } catch (e) {}

        if (typeof renderAllViews === 'function') {
            renderAllViews();
        }
        if (typeof showToast === 'function') {
            showToast('Data berhasil dipulihkan dari snapshot backup.', 'success');
        }
        if (typeof renderAutoBackupStatusUI === 'function') {
            renderAutoBackupStatusUI();
        }
        return true;
    } catch (e) {
        if (typeof showToast === 'function') {
            showToast('Gagal memulihkan data backup.', 'error');
        }
        return false;
    }
}

function renderAutoBackupStatusUI() {
    const container = document.getElementById('autobackup-panel-container');
    if (!container) return;

    const cfg = getAutoBackupConfig();
    const snaps = listRtBackupSnapshots();
    const lastTimeText = cfg.lastBackupAt
        ? new Date(cfg.lastBackupAt).toLocaleString('id-ID')
        : 'Belum ada backup';
    const lastGdriveText = cfg.lastGdriveSyncAt
        ? `${new Date(cfg.lastGdriveSyncAt).toLocaleString('id-ID')} (${cfg.lastGdriveStatus})`
        : 'Belum pernah dikirim';

    const rowsHtml = snaps.length
        ? snaps.map((s, idx) => {
            const dt = new Date(s.exportedAt).toLocaleString('id-ID');
            return `
                <div class="flex flex-wrap items-center justify-between gap-2 py-2 px-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
                    <div class="min-w-0">
                        <p class="font-bold text-slate-800">${idx === 0 ? 'Terbaru • ' : ''}${dt}</p>
                        <p class="text-slate-500">Pemicu: ${s.trigger} • ${s.totalRecords} total data</p>
                    </div>
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" onclick="restoreBackupSnapshotByKey('${s.key}')" class="px-2.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-semibold">Pulihkan</button>
                        <button type="button" onclick="downloadSnapshotByKey('${s.key}')" class="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold">Unduh JSON</button>
                    </div>
                </div>
            `;
        }).join('')
        : '<p class="text-xs text-slate-500">Belum ada snapshot tersimpan.</p>';

    container.innerHTML = `
        <div class="space-y-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 class="text-sm font-extrabold text-slate-900">Backup Otomatis Data RT 02</h3>
                    <p class="text-xs text-slate-500">Terakhir Lokal: <span class="font-semibold text-slate-700">${lastTimeText}</span> (${cfg.lastItemCount} data)</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <button type="button" onclick="toggleAutoBackupEnabled()" class="px-3 py-1.5 rounded-xl text-xs font-bold ${cfg.enabled ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-slate-200 text-slate-700'}">
                        ${cfg.enabled ? 'Aktif' : 'Nonaktif'}
                    </button>
                    <button type="button" onclick="runAutoBackupNow('manual', false)" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-600 hover:bg-sky-700 text-white">
                        Backup Sekarang
                    </button>
                </div>
            </div>

            <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                <label class="inline-flex items-center gap-2 cursor-pointer text-slate-700 font-medium">
                    <input type="checkbox" ${cfg.autoDownloadFile ? 'checked' : ''} onchange="toggleAutoDownloadFile(this.checked)" class="rounded border-slate-300 text-sky-600">
                    <span>Otomatis unduh file JSON ke perangkat saat backup</span>
                </label>
                <div class="flex flex-wrap items-center gap-2">
                    <div class="flex items-center gap-1.5">
                        <label for="autobackup-interval-input" class="text-slate-600 font-medium">Interval (jam):</label>
                        <input
                            type="number"
                            id="autobackup-interval-input"
                            min="1"
                            max="168"
                            step="0.5"
                            value="${Number(cfg.intervalHours) || 1}"
                            onkeydown="if(event.key==='Enter'){event.preventDefault();applyManualBackupInterval();}"
                            class="w-20 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-slate-900 font-bold text-center outline-none focus:ring-2 focus:ring-sky-500"
                        >
                        <button
                            type="button"
                            onclick="applyManualBackupInterval()"
                            class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white font-bold transition"
                        >
                            Set
                        </button>
                    </div>
                    <div class="flex items-center gap-1.5">
                        <label for="autobackup-target-hour-select" class="text-slate-600 font-medium">Jam khusus:</label>
                        <select
                            id="autobackup-target-hour-select"
                            onchange="changeScheduledBackupHour(this.value)"
                            class="px-2 py-1 rounded-lg border border-slate-300 bg-white text-slate-900 font-semibold outline-none focus:ring-2 focus:ring-sky-500"
                        >
                            <option value="" ${cfg.scheduledHour24 === null ? 'selected' : ''}>Setiap ${Number(cfg.intervalHours) || 1} jam</option>
                            ${Array.from({ length: 24 }, (_, h) => {
                                const hh = String(h).padStart(2, '0');
                                const sel = cfg.scheduledHour24 === h ? 'selected' : '';
                                return `<option value="${h}" ${sel}>Pukul ${hh}:00</option>`;
                            }).join('')}
                        </select>
                    </div>
                </div>
            </div>

            <!-- Google Drive Cloud Backup Webhook -->
            <div class="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2.5 text-xs">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <p class="font-extrabold text-emerald-900 flex items-center gap-1.5">
                        <i class="fa-brands fa-google-drive text-emerald-600"></i>
                        <span>Sinkronisasi Backup ke Google Drive (Apps Script)</span>
                    </p>
                    <span class="text-[11px] text-emerald-800">Status: ${lastGdriveText}</span>
                </div>
                <div class="flex flex-col sm:flex-row gap-2">
                    <input
                        type="url"
                        id="gdrive-webhook-url-input"
                        value="${cfg.gdriveWebhookUrl.replace(/"/g, '&quot;')}"
                        placeholder="https://script.google.com/macros/s/.../exec"
                        class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-emerald-300 bg-white text-slate-800 font-mono text-[11px] outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                    <div class="flex items-center gap-1.5 shrink-0">
                        <button type="button" onclick="saveGdriveWebhookFromUI()" class="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold">
                            Simpan URL
                        </button>
                        <button type="button" onclick="sendLatestBackupToGoogleDriveNow()" class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5">
                            <i class="fa-solid fa-cloud-arrow-up"></i>
                            <span>Kirim ke Drive</span>
                        </button>
                    </div>
                </div>
                <label class="inline-flex items-center gap-2 cursor-pointer text-emerald-900 font-medium">
                    <input type="checkbox" ${cfg.autoSendGdrive ? 'checked' : ''} onchange="toggleAutoSendGdrive(this.checked)" class="rounded border-emerald-400 text-emerald-600">
                    <span>Otomatis kirim backup ke Google Drive setiap kali backup berjalan</span>
                </label>
            </div>

            <div class="space-y-1.5 pt-1">
                <p class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Riwayat Snapshot Lokal (Maks. ${RT_AUTOBACKUP_MAX_SNAPS})</p>
                ${rowsHtml}
            </div>
        </div>
    `;
}

function downloadSnapshotByKey(snapKey) {
    try {
        const raw = localStorage.getItem(snapKey);
        if (!raw) return;
        downloadBackupJsonFile(JSON.parse(raw));
    } catch (e) {}
}

function toggleAutoBackupEnabled() {
    const cfg = getAutoBackupConfig();
    cfg.enabled = !cfg.enabled;
    saveAutoBackupConfig(cfg);
    restartAutoBackupTimer();
    renderAutoBackupStatusUI();
}

function toggleAutoDownloadFile(checked) {
    const cfg = getAutoBackupConfig();
    cfg.autoDownloadFile = Boolean(checked);
    saveAutoBackupConfig(cfg);
}

function changeAutoBackupInterval(hours, showFeedback = false) {
    const cfg = getAutoBackupConfig();
    const cleanHours = normalizeIntervalHours(hours);
    cfg.intervalHours = cleanHours;
    saveAutoBackupConfig(cfg);
    restartAutoBackupTimer();
    if (showFeedback && typeof showToast === 'function') {
        showToast(`Interval backup otomatis diatur ke setiap ${cleanHours} jam.`, 'success');
    }
    if (typeof renderAutoBackupStatusUI === 'function') {
        renderAutoBackupStatusUI();
    }
}

function changeScheduledBackupHour(rawHour) {
    const cfg = getAutoBackupConfig();
    const hourVal = normalizeTargetHour24(rawHour);
    cfg.scheduledHour24 = hourVal;
    cfg.lastScheduledHourRunKey = null;
    saveAutoBackupConfig(cfg);
    restartAutoBackupTimer();
    if (typeof showToast === 'function') {
        if (hourVal === null) {
            showToast(`Jadwal backup mengikuti interval setiap ${cfg.intervalHours} jam.`, 'success');
        } else {
            const hh = String(hourVal).padStart(2, '0');
            showToast(`Backup otomatis dijadwalkan aktif setiap pukul ${hh}:00.`, 'success');
        }
    }
    if (typeof renderAutoBackupStatusUI === 'function') {
        renderAutoBackupStatusUI();
    }
}

function applyManualBackupInterval() {
    const inputEl = document.getElementById('autobackup-interval-input');
    const raw = inputEl ? inputEl.value : 1;
    changeAutoBackupInterval(raw, true);
}

function checkScheduledClockHourBackup() {
    const cfg = getAutoBackupConfig();
    if (!cfg.enabled || cfg.scheduledHour24 === null) return;

    const now = new Date();
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    if (currentHour === cfg.scheduledHour24 && currentMinute >= 0 && currentMinute <= 2) {
        const y = now.getFullYear();
        const m = String(now.getMonth() + 1).padStart(2, '0');
        const d = String(now.getDate()).padStart(2, '0');
        const hh = String(cfg.scheduledHour24).padStart(2, '0');
        const runKey = `${y}-${m}-${d}_${hh}`;

        if (cfg.lastScheduledHourRunKey !== runKey) {
            cfg.lastScheduledHourRunKey = runKey;
            saveAutoBackupConfig(cfg);
            runAutoBackupNow(`jam-${hh}:00`, false);
        }
    }
}

function restartAutoBackupTimer() {
    if (_rtAutoBackupIntervalTimer) {
        clearInterval(_rtAutoBackupIntervalTimer);
        _rtAutoBackupIntervalTimer = null;
    }
    const cfg = getAutoBackupConfig();
    if (!cfg.enabled) return;

    // Always run a lightweight check every 30 seconds for exact clock-hour schedule ("Jam khusus")
    const hours = normalizeIntervalHours(cfg.intervalHours);
    const intervalMs = hours * 60 * 60 * 1000;
    let elapsedMs = 0;
    const tickMs = 30 * 1000;

    checkScheduledClockHourBackup();

    _rtAutoBackupIntervalTimer = setInterval(() => {
        const latest = getAutoBackupConfig();
        if (!latest.enabled) return;

        checkScheduledClockHourBackup();

        if (latest.scheduledHour24 === null) {
            elapsedMs += tickMs;
            if (elapsedMs >= intervalMs) {
                elapsedMs = 0;
                runAutoBackupNow(`interval-${hours}j`, false);
            }
        }
    }, tickMs);
}

function initAutoBackupSystem() {
    const cfg = getAutoBackupConfig();
    if (cfg.enabled) {
        runAutoBackupNow('startup', false);
    }
    restartAutoBackupTimer();

    if (typeof window.pushToSupabase === 'function' && !window._rtWrappedPushForBackup) {
        const origPush = window.pushToSupabase;
        window.pushToSupabase = async function (...args) {
            const res = await origPush.apply(this, args);
            scheduleAutoBackupDebounced('supabase-sync');
            return res;
        };
        window._rtWrappedPushForBackup = true;
    }

    window.addEventListener('storage', (ev) => {
        if (ev && ev.key && !ev.key.startsWith(RT_AUTOBACKUP_SNAP_PREFIX) && ev.key !== RT_AUTOBACKUP_PREFS_KEY) {
            scheduleAutoBackupDebounced('storage-update');
        }
    });

    if (typeof renderAutoBackupStatusUI === 'function') {
        renderAutoBackupStatusUI();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initAutoBackupSystem, 800);
});


async function pushAuditLogsToSupabase(entries) {
    const client = initSupabaseClient();
    if (!client || !Array.isArray(entries) || !entries.length) return;
    try {
        const rows = entries.filter(Boolean).map(l => ({
            id: Number(l.id),
            timestamp_label: String(l.timestamp || ''),
            actor: String(l.actor || 'Sistem'),
            action: String(l.action || 'Aktivitas'),
            detail: String(l.detail || '')
        }));
        if (!rows.length) return;
        const { error } = await client.from('audit_logs').upsert(rows, { onConflict: 'id' });
        if (error) console.warn('Gagal menyimpan audit log ke Supabase:', error.message || error);
    } catch (e) {
        console.warn('Error pushAuditLogsToSupabase:', e);
    }
}

async function clearAuditLogsFromSupabase() {
    const client = initSupabaseClient();
    if (!client) return;
    try {
        const { error } = await client.from('audit_logs').delete().gte('id', 0);
        if (error) console.warn('Gagal menghapus audit log di Supabase:', error.message || error);
    } catch (e) {
        console.warn('Error clearAuditLogsFromSupabase:', e);
    }
}
