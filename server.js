require('dotenv').config();
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');

const app = express();
const PORT = process.env.PORT || 3000;
const DEEPSEEK_MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const userHistory = new Map();

const MOVIES = [
  {
    title: '心灵奇旅',
    year: 2020,
    genres: ['动画', '治愈', '成长'],
    moods: ['疲惫', '迷茫', '低落', '需要治愈'],
    needs: ['放松', '疗愈', '找意义'],
    hooks: ['温暖', '轻松', '人生思考']
  },
  {
    title: '当幸福来敲门',
    year: 2006,
    genres: ['剧情', '励志'],
    moods: ['焦虑', '压力大', '低谷', '丧'],
    needs: ['鼓励', '重拾动力'],
    hooks: ['逆风翻盘', '父子情', '真实感']
  },
  {
    title: '楚门的世界',
    year: 1998,
    genres: ['剧情', '科幻', '思辨'],
    moods: ['无聊', '麻木', '想突破'],
    needs: ['思考', '换脑子'],
    hooks: ['设定新鲜', '反转', '自我觉醒']
  },
  {
    title: '海蒂和爷爷',
    year: 2015,
    genres: ['家庭', '治愈'],
    moods: ['疲惫', '烦躁', '需要安静'],
    needs: ['舒缓', '治愈'],
    hooks: ['风景疗愈', '情感细腻', '观感轻松']
  },
  {
    title: '盗梦空间',
    year: 2010,
    genres: ['科幻', '悬疑', '烧脑'],
    moods: ['想兴奋', '想刺激', '状态不错'],
    needs: ['烧脑', '沉浸'],
    hooks: ['高概念', '节奏强', '可二刷']
  },
  {
    title: '看不见的客人',
    year: 2016,
    genres: ['悬疑', '犯罪'],
    moods: ['想刺激', '无聊'],
    needs: ['反转', '紧张感'],
    hooks: ['高密度反转', '信息差博弈', '结局冲击']
  },
  {
    title: '小森林 夏秋篇',
    year: 2014,
    genres: ['生活', '治愈'],
    moods: ['很累', '社交耗竭', '心烦'],
    needs: ['慢下来', '安静陪伴'],
    hooks: ['低压力', '食物治愈', '节奏舒缓']
  },
  {
    title: '头脑特工队',
    year: 2015,
    genres: ['动画', '情感'],
    moods: ['情绪复杂', '低落', '焦虑'],
    needs: ['理解情绪', '被共情'],
    hooks: ['情绪可视化', '温暖幽默', '共鸣强']
  },
  {
    title: '怦然心动',
    year: 2010,
    genres: ['爱情', '青春'],
    moods: ['想开心', '想轻松'],
    needs: ['甜一点', '轻喜感'],
    hooks: ['轻甜不腻', '视角巧妙', '氛围明亮']
  },
  {
    title: '疯狂动物城',
    year: 2016,
    genres: ['动画', '喜剧', '冒险'],
    moods: ['无聊', '想放松'],
    needs: ['欢乐', '节奏快'],
    hooks: ['包袱密集', '价值表达友好', '观感轻快']
  }
];

const EMOTION_LEXICON = {
  疲惫: ['累', '疲惫', '没电', '困', '精疲力尽'],
  焦虑: ['焦虑', '紧张', '压力', '烦', '心慌'],
  低落: ['难过', '丧', '失落', '沮丧', '低落'],
  无聊: ['无聊', '不知道看什么', '随便', '打发时间'],
  迷茫: ['迷茫', '不知道怎么办', '人生', '方向'],
  想刺激: ['刺激', '爽', '反转', '悬疑', '惊悚', '烧脑'],
  想开心: ['开心', '快乐', '搞笑', '笑一笑', '轻松'],
  需要治愈: ['治愈', '温暖', '被安慰', '安静', '放松']
};

const NEED_LEXICON = {
  放松: ['放松', '轻松', '不费脑'],
  烧脑: ['烧脑', '推理', '谜题'],
  鼓励: ['鼓励', '励志', '动力'],
  反转: ['反转', '意外结局'],
  舒缓: ['慢节奏', '安静', '治愈'],
  欢乐: ['搞笑', '欢乐', '轻喜剧'],
  思考: ['思考', '哲学', '意义']
};

const deepseek = process.env.DEEPSEEK_API_KEY
  ? new OpenAI({
      apiKey: process.env.DEEPSEEK_API_KEY,
      baseURL: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com'
    })
  : null;

function inferProfile(text) {
  const normalized = String(text || '').toLowerCase();
  const emotions = [];
  const needs = [];

  for (const [label, words] of Object.entries(EMOTION_LEXICON)) {
    if (words.some((w) => normalized.includes(w))) emotions.push(label);
  }
  for (const [label, words] of Object.entries(NEED_LEXICON)) {
    if (words.some((w) => normalized.includes(w))) needs.push(label);
  }

  if (emotions.length === 0) emotions.push('无聊');
  if (needs.length === 0) {
    if (emotions.includes('想刺激')) needs.push('烧脑');
    if (emotions.includes('疲惫') || emotions.includes('需要治愈')) needs.push('放松');
    if (needs.length === 0) needs.push('放松');
  }

  return { emotions, needs };
}

function buildPlatformLinks(title) {
  const q = encodeURIComponent(title);
  return [
    { platform: '腾讯视频', url: `https://v.qq.com/x/search/?q=${q}` },
    { platform: '爱奇艺', url: `https://so.iqiyi.com/so/q_${q}` },
    { platform: '优酷', url: `https://so.youku.com/search_video/q_${q}` },
    { platform: '哔哩哔哩', url: `https://search.bilibili.com/all?keyword=${q}` }
  ];
}

function scoreMovie(movie, profile, historyTitles) {
  let score = 0;

  profile.emotions.forEach((e) => {
    if (movie.moods.includes(e)) score += 3;
  });

  profile.needs.forEach((n) => {
    if (movie.needs.includes(n)) score += 4;
  });

  movie.genres.forEach((g) => {
    if (historyTitles.genrePreference?.[g]) score += historyTitles.genrePreference[g] * 0.6;
  });

  if (historyTitles.watched?.includes(movie.title)) score -= 3;
  score += Math.random() * 0.8;
  return score;
}

function buildHistorySummary(historyState) {
  const genrePreference = historyState.genrePreference || {};
  const topGenre = Object.entries(genrePreference).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  return {
    watched: historyState.watched || [],
    genrePreference,
    topGenre
  };
}

function buildRuleReason(movie, profile, history) {
  const hitsMood = movie.moods.filter((m) => profile.emotions.includes(m));
  const hitsNeed = movie.needs.filter((n) => profile.needs.includes(n));

  const chunks = [];
  if (hitsMood.length) chunks.push(`你现在是“${hitsMood.join(' / ')}”状态`);
  if (hitsNeed.length) chunks.push(`它能满足你“${hitsNeed.join(' / ')}”的需求`);
  if (history.topGenre) chunks.push(`你近期偏爱${history.topGenre}类型`);
  if (!chunks.length) chunks.push('这部片在情绪价值和节奏上对当前状态友好');

  return `${chunks.join('；')}。关键词：${movie.hooks.slice(0, 2).join('、')}。`;
}

function pickRuleBased(text, history, limit = 3) {
  const profile = inferProfile(text);
  const ranked = MOVIES
    .map((m) => ({ movie: m, score: scoreMovie(m, profile, history) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ movie }) => ({
      title: movie.title,
      year: movie.year,
      genres: movie.genres,
      reason: buildRuleReason(movie, profile, history),
      links: buildPlatformLinks(movie.title)
    }));

  return { inferred: profile, recommendations: ranked };
}

function updateUserHistory(uid, picks) {
  const state = userHistory.get(uid) || { watched: [], genrePreference: {} };
  picks.forEach((item) => {
    const full = MOVIES.find((m) => m.title === item.title);
    if (!full) return;
    if (!state.watched.includes(item.title)) state.watched.push(item.title);
    full.genres.forEach((g) => {
      state.genrePreference[g] = (state.genrePreference[g] || 0) + 1;
    });
  });
  userHistory.set(uid, state);
}

function safeParseJSON(raw) {
  try {
    return JSON.parse(raw);
  } catch (_) {
    return null;
  }
}

async function deepseekRecommend(text, history) {
  const seedProfile = inferProfile(text);
  const candidates = MOVIES
    .map((m) => ({ movie: m, score: scoreMovie(m, seedProfile, history) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map(({ movie }) => ({
      title: movie.title,
      year: movie.year,
      genres: movie.genres,
      moods: movie.moods,
      needs: movie.needs,
      hooks: movie.hooks
    }));

  const completion = await deepseek.chat.completions.create({
    model: DEEPSEEK_MODEL,
    temperature: 0.6,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content:
          '你是电影推荐助手。你只能从候选电影中选择2-3部推荐。你必须只输出JSON对象，结构为 {"inferred":{"emotions":[...],"needs":[...]},"picks":[{"title":"","reason":"","matchTags":[...]}]}。理由必须结合用户状态和历史偏好，每条不超过90字。'
      },
      {
        role: 'user',
        content: JSON.stringify(
          {
            user_input: text,
            history_summary: {
              watched: history.watched.slice(-12),
              top_genre: history.topGenre,
              genre_preference: history.genrePreference
            },
            candidate_movies: candidates
          },
          null,
          2
        )
      }
    ]
  });

  const content = completion.choices?.[0]?.message?.content || '{}';
  const payload = safeParseJSON(content);

  if (!payload || !Array.isArray(payload.picks)) {
    throw new Error('DeepSeek返回结果不可解析');
  }

  const seen = new Set();
  const recommendations = [];

  for (const pick of payload.picks) {
    const movie = MOVIES.find((m) => m.title === pick.title);
    if (!movie || seen.has(movie.title)) continue;
    seen.add(movie.title);
    recommendations.push({
      title: movie.title,
      year: movie.year,
      genres: movie.genres,
      reason: pick.reason,
      links: buildPlatformLinks(movie.title)
    });
  }

  if (recommendations.length < 2) {
    throw new Error('DeepSeek候选不足');
  }

  return {
    inferred: payload.inferred || seedProfile,
    recommendations: recommendations.slice(0, 3)
  };
}

app.post('/api/recommend', async (req, res) => {
  const { text, userId } = req.body || {};

  if (!text || !String(text).trim()) {
    return res.status(400).json({ error: '请输入一句话描述你现在的心情或需求。' });
  }

  const uid = userId || 'guest';
  const state = userHistory.get(uid) || { watched: [], genrePreference: {} };
  const history = buildHistorySummary(state);

  try {
    const aiResult = deepseek
      ? await deepseekRecommend(text, history)
      : pickRuleBased(text, history);

    updateUserHistory(uid, aiResult.recommendations);

    return res.json({
      input: text,
      inferred: aiResult.inferred,
      recommendations: aiResult.recommendations,
      mode: deepseek ? 'deepseek' : 'fallback'
    });
  } catch (error) {
    console.error('DeepSeek recommendation failed, fallback to rules:', error.message);

    const fallback = pickRuleBased(text, history);
    updateUserHistory(uid, fallback.recommendations);

    return res.json({
      input: text,
      inferred: fallback.inferred,
      recommendations: fallback.recommendations,
      mode: 'fallback'
    });
  }
});

app.get('/api/health', (_, res) => {
  res.json({ ok: true, mode: deepseek ? 'deepseek-ready' : 'fallback-only', time: new Date().toISOString() });
});

app.listen(PORT, () => {
  if (!deepseek) {
    console.warn('DEEPSEEK_API_KEY is missing, running in fallback mode.');
  }
  console.log(`Movie recommender running at http://localhost:${PORT}`);
});
