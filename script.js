const searchForm = document.getElementById('searchForm');
const findBtn = document.getElementById('findBtn');
const input = document.getElementById('input');
const message = document.getElementById('message');
const profileCard = document.getElementById('profileCard');
const pageSelect = document.getElementById('pageSelect');
const profilePage = document.getElementById('profilePage');
const repoPage = document.getElementById('repoPage');
const photo = document.querySelector('.photo');
const username = document.querySelector('.username');
const nameTag = document.querySelector('.nameTag');
const bio = document.querySelector('.bio');
const link_account = document.querySelector('.link-account');
const followersValue = document.querySelector('.followers-value');
const followingValue = document.querySelector('.following-value');
const reposValue = document.querySelector('.repos-value');
const location_user = document.querySelector('.location-user');
const joined = document.querySelector('.joined');
const contributionNote = document.getElementById('contributionNote');
const contributionGraph = document.getElementById('contributionGraph');
const graphScroll = document.getElementById('graphScroll');
const statsBox = document.getElementById('statsBox');
const statsImage = document.getElementById('statsImage');
const repoNote = document.getElementById('repoNote');
const repoList = document.getElementById('repoList');

const SIMPAN_MS = 10 * 60 * 1000; // hasil disimpan 10 menit supaya kuota API tidak cepat habis
let currentUser = null;

// function format number: 1200 -> 1.2K, 1500000 -> 1.5M
function formatNumber(n) {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

// function format Date
function formatDate(dateStr) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric'
  });
}

// function rapikan input: "@nama" dan "https://github.com/nama" juga diterima
function rapikanUsername(teks) {
  return teks.trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, '')
    .replace(/^@/, '')
    .replace(/[/?#].*$/, '');
}

function showMessage(teks, isError = false) {
  message.textContent = teks;
  message.classList.toggle('error', isError);
}

// simpanan sementara di browser; kalau diblokir, aplikasi tetap jalan
function bacaSimpanan(url) {
  try {
    const item = JSON.parse(sessionStorage.getItem(url));
    return item && Date.now() - item.waktu < SIMPAN_MS ? item.data : null;
  } catch {
    return null;
  }
}

function simpan(url, data) {
  try {
    sessionStorage.setItem(url, JSON.stringify({ waktu: Date.now(), data }));
  } catch {
    // penyimpanan penuh atau diblokir, tidak masalah
  }
}

// function fetch data API. Kalau gagal, melempar Error dengan pesan untuk pengguna
async function ambilData(url) {
  const tersimpan = bacaSimpanan(url);
  if (tersimpan) return tersimpan;

  let response;
  try {
    response = await fetch(url);
  } catch {
    throw new Error('Could not connect. Check your internet connection and try again.');
  }

  if (response.status === 404) {
    const error = new Error('Not found.');
    error.notFound = true;
    throw error;
  }

  // 403 atau 429 berarti kuota API habis, bukan user tidak ditemukan
  if (response.status === 403 || response.status === 429) {
    const reset = Number(response.headers.get('x-ratelimit-reset'));
    const jam = reset
      ? ` after ${new Date(reset * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`
      : ' in a few minutes';
    throw new Error(`GitHub API limit reached. Try again${jam}.`);
  }

  if (!response.ok) throw new Error('The service is having problems. Try again later.');

  const data = await response.json();
  simpan(url, data);
  return data;
}

// function tampilkan data profile
function showProfile(user) {
  photo.src = user.avatar_url;
  photo.alt = `${user.login}'s avatar`;
  username.textContent = user.name || user.login;
  nameTag.textContent = `@${user.login}`;
  bio.textContent = user.bio || 'No bio provided.';
  link_account.href = user.html_url;
  followersValue.textContent = formatNumber(user.followers);
  followingValue.textContent = formatNumber(user.following);
  reposValue.textContent = formatNumber(user.public_repos);
  location_user.textContent = user.location || 'Location not available';
  joined.textContent = `Joined ${formatDate(user.created_at)}`;
}

// function kartu statistik (gambar dari layanan lain)
function showStats(user) {
  statsBox.hidden = true; // baru tampil setelah gambarnya terbukti benar
  statsImage.src = `https://github-readme-stats.vercel.app/api?username=${encodeURIComponent(user.login)}&show_icons=true&bg_color=08091a&title_color=c760b0&text_color=f0e6ff&icon_color=e491c9&hide_border=true&disable_animations=true`;
}

// saat gagal, layanan itu tetap mengirim gambar "Something went wrong" dengan status 200.
// bentuknya jauh lebih pipih (577x120) dari kartu asli (467x195), jadi dibedakan dari ukurannya
statsImage.addEventListener('load', () => {
  statsBox.hidden = statsImage.naturalHeight / statsImage.naturalWidth < 0.3;
});

// function grafik kontribusi: satu kolom per minggu, dimulai hari Minggu
async function showContributions(user) {
  contributionGraph.replaceChildren();
  graphScroll.hidden = true;
  contributionNote.textContent = 'Loading...';

  try {
    const data = await ambilData(`https://github-contributions-api.jogruber.de/v4/${encodeURIComponent(user.login)}?y=last`);
    if (user !== currentUser) return; // sudah mencari user lain

    data.contributions.forEach((hari, i) => {
      const kotak = document.createElement('span');
      kotak.className = `day level-${hari.level}`;
      kotak.title = `${formatDate(`${hari.date}T00:00`)}: ${hari.count} contributions`;
      if (i === 0) kotak.style.gridRowStart = new Date(`${hari.date}T00:00`).getDay() + 1;
      contributionGraph.append(kotak);
    });
    const total = `${data.total.lastYear.toLocaleString('en-US')} contributions`;
    contributionNote.textContent = total;
    graphScroll.setAttribute('aria-label', `Contribution graph: ${total} in the last year`);
    graphScroll.hidden = false;
    graphScroll.scrollLeft = graphScroll.scrollWidth; // di HP, mulai dari minggu terbaru
  } catch {
    if (user === currentUser) contributionNote.textContent = 'Contribution data is not available.';
  }
}

function buatElemen(tag, className, teks) {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = teks;
  return el;
}

// function 6 repository dengan bintang terbanyak
async function showTopRepos(user) {
  repoList.replaceChildren();
  if (user.public_repos === 0) {
    repoNote.textContent = 'This user has no public repositories.';
    return;
  }
  repoNote.textContent = 'Loading...';

  try {
    const data = await ambilData(`https://api.github.com/search/repositories?q=user:${encodeURIComponent(user.login)}&sort=stars&order=desc&per_page=6`);
    if (user !== currentUser) return;

    repoNote.textContent = data.items.length ? 'Sorted by stars, forks not included' : 'No repositories to show.';
    data.items.forEach((repo) => {
      const link = buatElemen('a', 'repo-name', repo.name);
      link.href = repo.html_url;
      link.target = '_blank';
      link.rel = 'noopener';

      const meta = buatElemen('p', 'repo-meta', '');
      if (repo.language) meta.append(buatElemen('span', 'repo-language', repo.language));
      meta.append(
        buatElemen('span', '', `★ ${formatNumber(repo.stargazers_count)}`),
        buatElemen('span', '', `Forks ${formatNumber(repo.forks_count)}`)
      );

      const item = document.createElement('li');
      item.className = 'repo';
      item.append(link, buatElemen('p', 'repo-description', repo.description || 'No description.'), meta);
      repoList.append(item);
    });
  } catch (error) {
    if (user === currentUser) repoNote.textContent = error.message;
  }
}

// function pindah halaman Profile / Top Repository
function showPage() {
  const isRepo = pageSelect.value === 'repo';
  profilePage.hidden = isRepo;
  repoPage.hidden = !isRepo;
  if (isRepo && currentUser) showTopRepos(currentUser);
}

pageSelect.addEventListener('change', showPage);

// submit jalan untuk klik tombol maupun tombol Enter
searchForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (findBtn.disabled) return;

  const inputValue = rapikanUsername(input.value);
  if (!inputValue) {
    showMessage('Enter a GitHub username first.', true);
    input.focus();
    return;
  }

  findBtn.disabled = true;
  findBtn.textContent = 'Searching...';
  showMessage('');

  try {
    const user = await ambilData(`https://api.github.com/users/${encodeURIComponent(inputValue)}`);
    currentUser = user;
    showProfile(user);
    pageSelect.value = 'profile';
    showPage();
    profileCard.hidden = false;
    showContributions(user);
    showStats(user);
  } catch (error) {
    currentUser = null;
    profileCard.hidden = true; // jangan tampilkan hasil lama untuk pencarian yang gagal
    showMessage(error.notFound ? `User "${inputValue}" was not found.` : error.message, true);
  } finally {
    findBtn.disabled = false;
    findBtn.textContent = 'Find Now';
  }
});
