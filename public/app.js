const queryInput = document.getElementById('query');
const submitBtn = document.getElementById('submitBtn');
const statusText = document.getElementById('statusText');
const resultList = document.getElementById('resultList');
const resultTpl = document.getElementById('resultTpl');

const userIdKey = 'movie_reco_user_id';
let userId = localStorage.getItem(userIdKey);
if (!userId) {
  userId = `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  localStorage.setItem(userIdKey, userId);
}

function setLoading(loading) {
  submitBtn.disabled = loading;
  submitBtn.textContent = loading ? '推荐中...' : '立即推荐';
}

function renderResults(payload) {
  resultList.innerHTML = '';
  payload.recommendations.forEach((movie) => {
    const node = resultTpl.content.cloneNode(true);
    node.querySelector('.movie-title').textContent = movie.title;
    node.querySelector('.movie-meta').textContent = `${movie.year} · ${movie.genres.join(' / ')}`;
    node.querySelector('.reason').textContent = movie.reason;

    const tagRow = node.querySelector('.tag-row');
    movie.genres.forEach((g) => {
      const span = document.createElement('span');
      span.className = 'tag';
      span.textContent = g;
      tagRow.appendChild(span);
    });

    const linkRow = node.querySelector('.link-row');
    movie.links.forEach((link) => {
      const a = document.createElement('a');
      a.className = 'platform-link';
      a.href = link.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.textContent = `去${link.platform}`;
      linkRow.appendChild(a);
    });

    resultList.appendChild(node);
  });

  const mood = payload.inferred.emotions.join(' / ');
  const need = payload.inferred.needs.join(' / ');
  statusText.textContent = `识别到你当前偏向：${mood}；想获得：${need}。已给出最匹配的 3 部电影。`;
}

async function runRecommend() {
  const text = queryInput.value.trim();
  if (!text) {
    statusText.textContent = '先输入一句你的状态，比如“今天很累想看治愈的”。';
    return;
  }

  setLoading(true);
  statusText.textContent = '正在分析你的情绪和需求...';

  try {
    const resp = await fetch('/api/recommend', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, userId })
    });

    const data = await resp.json();
    if (!resp.ok) throw new Error(data.error || '推荐失败');

    renderResults(data);
  } catch (err) {
    statusText.textContent = `出错了：${err.message}`;
  } finally {
    setLoading(false);
  }
}

submitBtn.addEventListener('click', runRecommend);
queryInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') runRecommend();
});
