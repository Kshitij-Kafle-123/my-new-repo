// Tiny interaction: toggle subtle animation on the hero background
const toggle = document.getElementById('toggle');
const hero = document.querySelector('.hero-inner');
let running = false;
toggle.addEventListener('click', ()=>{
  running = !running;
  if(running){
    hero.classList.add('animate');
    toggle.textContent = 'Stop';
  } else {
    hero.classList.remove('animate');
    toggle.textContent = 'Animate';
  }
});

// smooth scroll for internal links
document.querySelectorAll('a[href^="#"]').forEach(a=>{
  a.addEventListener('click', e=>{
    const target = document.querySelector(a.getAttribute('href'));
    if(target){
      e.preventDefault();
      target.scrollIntoView({behavior:'smooth', block:'start'});
    }
  })
});

// YouTube embed helper
const ytInput = document.getElementById('yt-input');
const embedBtn = document.getElementById('embed-btn');
const embedOutput = document.getElementById('embed-output');
const openChannel = document.getElementById('open-channel');

function extractYouTubeID(url){
  if(!url) return null;
  try{
    const u = new URL(url);
    // youtu.be short link
    if(u.hostname === 'youtu.be'){
      return u.pathname.slice(1);
    }
    // shorts links: /shorts/ID
    if(u.pathname.startsWith('/shorts/')){
      return u.pathname.split('/shorts/')[1];
    }
    // embed path
    if(u.pathname.startsWith('/embed/')){
      return u.pathname.split('/embed/')[1];
    }
    // watch?v=ID or v=ID
    if(u.searchParams.get('v')){
      return u.searchParams.get('v');
    }
    // sometimes the URL is like /watch/ or other forms
    // fallback: attempt to find v= in raw string
    const m = url.match(/(?:v=|\/v\/|embed\/|youtu\.be\/)([A-Za-z0-9_-]{6,})/);
    return m ? m[1] : null;
  }catch(e){
    return null;
  }
}

function showMessage(msg){
  embedOutput.innerHTML = `<div class="message">${msg}</div>`;
}

let ytPlayer = null;
function loadYouTubeAPI(cb){
  if(window.YT && YT.Player) return cb();
  if(document.querySelector('script[src="https://www.youtube.com/iframe_api"]')){
    const waiter = setInterval(()=>{ if(window.YT && YT.Player){ clearInterval(waiter); cb(); } }, 100);
    return;
  }
  const tag = document.createElement('script');
  tag.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(tag);
  const waiter = setInterval(()=>{ if(window.YT && YT.Player){ clearInterval(waiter); cb(); } }, 100);
}

function showEmbedFallback(url, message){
  embedOutput.innerHTML = `<div class="embed-wrap">
      <div id="yt-player"></div>
      <div class="embed-fallback">${message || 'Unable to play this video in the embed.'} <a href="${url}" target="_blank" rel="noopener">Open on YouTube</a></div>
    </div>`;
}

function embedFromInput(){
  const url = ytInput.value.trim();
  const id = extractYouTubeID(url);
  if(id){
    loadYouTubeAPI(()=>{
      // prepare container
      embedOutput.innerHTML = `<div class="embed-wrap"><div id="yt-player"></div><div class="embed-fallback">If playback is blocked, <a href="${url}" target="_blank" rel="noopener">open on YouTube</a>.</div></div>`;
      if(ytPlayer && ytPlayer.destroy) try{ ytPlayer.destroy(); }catch(e){}
      ytPlayer = new YT.Player('yt-player', {
        height: '506',
        width: '900',
        videoId: id,
        playerVars: { rel: 0, playsinline: 1, modestbranding: 1 },
        events: {
          onReady: (e)=>{
            // optionally autoplay muted: e.target.playVideo();
          },
          onError: (e)=>{
            // e.data: 2,5,100,101,150 etc.
            const code = e.data;
            if(code === 101 || code === 150){
              showEmbedFallback(url, 'Embedding for this video has been disabled by the video owner.');
            } else if(code === 100){
              showEmbedFallback(url, 'The requested video was not found. It may have been removed.');
            } else {
              showEmbedFallback(url, 'An error occurred while trying to play the video.');
            }
          }
        }
      });
    });
    return;
  }

  // detect channel handle (/@handle) or channel id
  if(/youtube\.com\/(?:@|channel\/|c\/)/i.test(url)){
    showMessage('Provided link appears to be a channel link. Paste a specific video URL to embed a video, or open the channel in a new tab.');
    if(openChannel) openChannel.href = url;
    return;
  }

  showMessage('Could not parse a YouTube video from that link. Please paste a video URL (e.g. https://www.youtube.com/watch?v=VIDEO_ID).');
}

embedBtn.addEventListener('click', embedFromInput);

// Auto-embed if the input contains a video link on load
window.addEventListener('DOMContentLoaded', ()=>{
  if(ytInput && ytInput.value && ytInput.value.trim().length>0){
    embedFromInput();
  }
});

