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
            iuranRes, arisanRes, kegRes, settingsRes, usersRes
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
            client.from('users').select('*').order('id', { ascending: true })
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
