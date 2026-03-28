/* 
 * SocialDL - App Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- UI Elements ---
    const dlInput = document.getElementById('dl-url');
    const btnFetch = document.getElementById('btn-fetch');
    const resultSection = document.getElementById('result-section');
    const historySection = document.getElementById('history-section');
    const btnInstall = document.getElementById('btn-install');
    const installBanner = document.getElementById('install-banner');

    // --- PWA Logic ---
    let deferredPrompt;

    // Register Service Worker
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('./sw.js')
                .then(reg => console.log('SW Registered', reg))
                .catch(err => console.log('SW Registration Failed', err));
        });
    }

    // Handle Installation
    window.addEventListener('beforeinstallprompt', (e) => {
        // Prevent Chrome 67 and earlier from automatically showing the prompt
        e.preventDefault();
        // Stash the event so it can be triggered later.
        deferredPrompt = e;
        // Show the install banner
        installBanner.classList.remove('hidden');
    });

    btnInstall?.addEventListener('click', (e) => {
        // Hide the banner
        installBanner.classList.add('hidden');
        // Show the prompt
        deferredPrompt.prompt();
        // Wait for the user to respond to the prompt
        deferredPrompt.userChoice.then((choiceResult) => {
            if (choiceResult.outcome === 'accepted') {
                console.log('User accepted the A2HS prompt');
            } else {
                console.log('User dismissed the A2HS prompt');
            }
            deferredPrompt = null;
        });
    });

    // --- Theme Logic ---
    const toggleSwitch = document.querySelector('#checkbox');
    const currentTheme = localStorage.getItem('theme') || 'light';

    if (currentTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        if (toggleSwitch) toggleSwitch.checked = true;
    }

    function switchTheme(e) {
        if (e.target.checked) {
            document.documentElement.setAttribute('data-theme', 'dark');
            localStorage.setItem('theme', 'dark');
        } else {
            document.documentElement.setAttribute('data-theme', 'light');
            localStorage.setItem('theme', 'light');
        }
    }

    toggleSwitch?.addEventListener('change', switchTheme, false);

    // --- Paste Logic ---
    const btnPaste = document.querySelector('#btn-paste');
    btnPaste?.addEventListener('click', async () => {
        try {
            const text = await navigator.clipboard.readText();
            dlInput.value = text;
            dlInput.focus();
        } catch (err) {
            console.error('Clipboard access denied:', err);
            // Fallback for older browsers or denied permissions
            alert('Cannot access clipboard. Please paste manually.');
        }
    });

    // --- Core Download Functionality ---

    // Fetch Logic
    btnFetch.addEventListener('click', async () => {
        const url = dlInput.value.trim();
        
        if (!url) {
            alert('Please paste a valid link!');
            return;
        }

        // Validate platform
        const validPlatforms = ['facebook.com', 'fb.watch', 'x.com', 'twitter.com', 'threads.net', 'instagram.com'];
        if (!validPlatforms.some(platform => url.includes(platform))) {
            alert('Unsupported link. Please paste a link from Facebook, X, Instagram or Threads.');
            return;
        }

        startLoading();

        try {
            // Detect platform
            let platformName = "Video";
            let accentColor = "#d81b60";

            if (url.includes('facebook') || url.includes('fb.')) platformName = "Facebook Reel";
            else if (url.includes('twitt') || url.includes('x.com')) platformName = "X / Twitter";
            else if (url.includes('threads')) platformName = "Threads";
            else if (url.includes('insta')) platformName = "Instagram";

            // Mock processing delay
            await new Promise(r => setTimeout(r, 2000));

            const mockData = {
                title: `${platformName} Content`,
                // Using a more stable sample video for the demo
                videoUrl: 'https://vjs.zencdn.net/v/oceans.mp4',
                thumbnail: 'https://images.unsplash.com/photo-1505118380757-91f5f5632de0?auto=format&fit=crop&w=800&q=80',
                platform: platformName
            };

            showResult(mockData);
            saveToHistory(url, mockData);
            dlInput.value = '';

        } catch (error) {
            console.error('Fetch Error:', error);
            alert('An error occurred. Check connection and try again.');
        } finally {
            stopLoading();
        }
    });

    function startLoading() {
        btnFetch.disabled = true;
        btnFetch.querySelector('.neu-loader').style.display = 'block';
        btnFetch.querySelector('.btn-text').innerText = 'Extracting...';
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
                style="width: 100%; display: block;">
            </video>
        `;
        
        const dlBtn = document.getElementById('btn-download-final');
        dlBtn.href = data.videoUrl;
        dlBtn.target = "_blank";
        
        resultSection.scrollIntoView({ behavior: 'smooth' });
    }

    function saveToHistory(url, data) {
        let history = JSON.parse(localStorage.getItem('dl_history') || '[]');
        const newItem = { 
            title: data.platform, 
            date: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            icon: data.platform.split(' ')[0].toLowerCase() 
        };
        history.unshift(newItem);
        history = history.slice(0, 5);
        localStorage.setItem('dl_history', JSON.stringify(history));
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
                        <p style="font-size: 0.7rem; color: #a3b1c6;">${item.date}</p>
                    </div>
                    <i data-lucide="check" style="color: var(--accent); width: 16px;"></i>
                </div>
            `).join('');
            if (window.lucide) lucide.createIcons();
        }
    }

    updateHistoryUI();
});
