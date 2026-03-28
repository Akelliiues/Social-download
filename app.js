/* 
 * SocialDL - Final Universal MP4 Version
 * Real API + MP4 Filtering + Theme Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- 🧹 เคลียร์งานเก่าออกทันทีเมื่อเปิด/รีเฟรชหน้าเพจ ---
    localStorage.removeItem('dl_history');
    
    // UI Elements
    const dlInput = document.getElementById('dl-url');
    const btnFetch = document.getElementById('btn-fetch');
    const resultSection = document.getElementById('result-section');
    const historySection = document.getElementById('history-section');
    const btnPaste = document.querySelector('#btn-paste');

    // UI Initialization
    resultSection.classList.add('hidden');
    historySection.classList.add('hidden');

    // --- 🛠️ Theme Logic ---
    const toggleSwitch = document.querySelector('#checkbox');
    const currentTheme = localStorage.getItem('theme') || 'light';
    if (currentTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        if (toggleSwitch) toggleSwitch.checked = true;
    }
    toggleSwitch?.addEventListener('change', (e) => {
        const theme = e.target.checked ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
    });

    // --- 📋 Paste Clipboard Logic ---
    btnPaste?.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            dlInput.value = text;
            dlInput.focus();
        } catch (err) {
            console.warn('Clipboard access denied');
        }
    });

    // --- 🚀 Main Universal MP4 Download Logic ---
    btnFetch.addEventListener('click', async () => {
        const url = dlInput.value.trim();
        if (!url || (!url.startsWith('http') && !url.startsWith('https'))) {
            return alert('❌ โปรดวางลิงก์วิดีโอที่ถูกต้อง (เริ่มต้นด้วย http/https)');
        }

        startLoading();
        resultSection.classList.add('hidden');

        try {
            // ใช้ API แบบเปิดกว้าง (Universal Downloader)
            const apiUrl = `https://api.v1.snapany.com/v1/downloader?url=${encodeURIComponent(url)}`;
            const response = await fetch(apiUrl);
            
            if (!response.ok) throw new Error('API Error');
            const data = await response.json();

            if (data && data.data && data.data.medias && data.data.medias.length > 0) {
                // *** 🎯 กรองเฉพาะไฟล์ MP4 เท่านั้น (ตามคำขอของผู้ใช้) ***
                const mp4Files = data.data.medias.filter(m => m.extension === 'mp4');
                
                if (mp4Files.length > 0) {
                    // เลือกไฟล์ MP4 คุณภาพที่ดีที่สุด
                    const video = mp4Files.find(m => m.quality === 'HD') || mp4Files[0];
                    
                    const videoData = {
                        title: data.data.title || "Universal MP4 Downloader",
                        videoUrl: video.url,
                        thumbnail: data.data.thumbnail || '',
                        platform: "DOWNLOAD READY"
                    };

                    showResult(videoData);
                    saveToHistory(videoData);
                    dlInput.value = '';
                } else {
                    throw new Error('ไม่พบไฟล์ MP4 (อาจเป็นรูปแบบอื่น เช่น M3U8/WEBM ซึ่งแอปนี้ไม่รองรับ)');
                }
            } else {
                throw new Error('ไม่พบข้อมูลวิดีโอ (อาจเป็นวิดีโอส่วนตัว หรือเว็บไซต์นี้ไม่ได้รับการสนับสนุน)');
            }

        } catch (error) {
            console.error('Download Error:', error);
            alert('⚠️ วิดีโอติดการตั้งค่าความเป็นส่วนตัว หรือไม่สามารถดาวน์โหลดเป็น MP4 ได้ในขณะนี้');
            resultSection.classList.add('hidden');
        } finally {
            stopLoading();
        }
    });

    function startLoading() {
        btnFetch.disabled = true;
        btnFetch.querySelector('.neu-loader').style.display = 'block';
        btnFetch.querySelector('.btn-text').innerText = 'กำลังตรวจสอบลิงก์...';
    }

    function stopLoading() {
        btnFetch.disabled = false;
        btnFetch.querySelector('.neu-loader').style.display = 'none';
        btnFetch.querySelector('.btn-text').innerText = 'Download Now';
    }

    function showResult(data) {
        resultSection.classList.remove('hidden');
        document.getElementById('video-title').innerText = data.title;
        
        const previewEl = document.getElementById('video-preview');
        previewEl.innerHTML = `
            <video 
                src="${data.videoUrl}" 
                poster="${data.thumbnail}" 
                controls 
                autoplay 
                muted 
                playsinline 
                style="width: 100%; display: block; border-radius: 8px;">
            </video>
        `;
        
        const dlBtn = document.getElementById('btn-download-final');
        dlBtn.href = data.videoUrl;
        dlBtn.download = data.title.replace(/\s+/g, '_') + '.webm';
        dlBtn.target = "_blank";
        
        resultSection.scrollIntoView({ behavior: 'smooth' });
    }

    function saveToHistory(data) {
        let history = JSON.parse(localStorage.getItem('dl_history') || '[]');
        history.unshift({ title: data.platform, date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) });
        localStorage.setItem('dl_history', JSON.stringify(history.slice(0, 5)));
        updateHistoryUI();
    }

    function updateHistoryUI() {
        const history = JSON.parse(localStorage.getItem('dl_history') || '[]');
        if (history.length > 0) {
            historySection.classList.remove('hidden');
            const list = document.getElementById('history-list');
            list.innerHTML = history.map(item => `
                <div class="history-item">
                    <div>
                        <p style="font-weight: 600;">${item.title}</p>
                        <p style="font-size: 0.7rem; color: #a3b1c6;">สำเร็จ • ${item.date}</p>
                    </div>
                    <i data-lucide="check" style="color: var(--accent); width: 16px;"></i>
                </div>
            `).join('');
            if (window.lucide) lucide.createIcons();
        }
    }

    // --- 🎥 Screen Capture Logic (Alternative for Private Videos) ---
    const btnStartCapture = document.getElementById('btn-start-capture');
    const btnStopCapture = document.getElementById('btn-stop-capture');
    const recordingHud = document.getElementById('recording-hud');
    const recordingTimer = document.getElementById('recording-timer');
    
    let mediaRecorder;
    let recordedChunks = [];
    let startTime;
    let timerInterval;

    btnStartCapture.addEventListener('click', async () => {
        try {
            // ขออนุญาตอัดหน้าจอ (เลือก Tab)
            const stream = await navigator.mediaDevices.getDisplayMedia({
                video: { cursor: "always" },
                audio: true // พยายามดึงเสียงจาก Tab ด้วย
            });

            startRecording(stream);
        } catch (err) {
            console.error("Error starting capture:", err);
            alert("❌ ไม่สามารถเริ่มการแคปได้: " + err.message);
        }
    });

    function startRecording(stream) {
        recordedChunks = [];
        
        // ตรวจสอบ MimeType ที่รองรับ
        const types = [
            'video/webm;codecs=vp9,opus',
            'video/webm;codecs=vp8,opus',
            'video/webm',
            'video/mp4'
        ];
        const mimeType = types.find(type => MediaRecorder.isTypeSupported(type)) || '';
        
        mediaRecorder = new MediaRecorder(stream, { mimeType });

        mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) recordedChunks.push(e.data);
        };

        mediaRecorder.onstop = () => {
            const blob = new Blob(recordedChunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            
            // แสดงผลใน Result Section
            const videoData = {
                title: "Screen Captured Video",
                videoUrl: url,
                thumbnail: '', // ไม่มีการพรีวิว thumbnail
                platform: "CAPTURED"
            };
            showResult(videoData);
            
            // จัดการหยุดการแชร์หน้าจอ
            stream.getTracks().forEach(track => track.stop());
            
            // รีเซ็ต UI
            stopTimer();
            recordingHud.classList.add('hidden');
            btnStartCapture.classList.remove('hidden');
        };

        mediaRecorder.start();
        
        // UI Updates
        btnStartCapture.classList.add('hidden');
        recordingHud.classList.remove('hidden');
        startTimer();

        // ดักจับถ้าผู้ใช้กด "Stop Sharing" จากแถบของ Chrome เอง
        stream.getVideoTracks()[0].onended = () => {
            if (mediaRecorder.state !== 'inactive') mediaRecorder.stop();
        };
    }

    btnStopCapture.addEventListener('click', () => {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
        }
    });

    function startTimer() {
        startTime = Date.now();
        timerInterval = setInterval(() => {
            const diff = Date.now() - startTime;
            const mins = Math.floor(diff / 60000).toString().padStart(2, '0');
            const secs = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
            recordingTimer.innerText = `${mins}:${secs}`;
        }, 1000);
    }

    function stopTimer() {
        clearInterval(timerInterval);
        recordingTimer.innerText = "00:00";
    }
});
