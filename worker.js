export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    try {
      const { message, childName, lesson, tts } = await request.json();

      if (tts) {
        const clean = String(tts).replace(/[*#_`~👵🏻🎙🔊]/g, "").slice(0, 320);
        const refUrl = "https://mrtvhtn." + "github.io/sanbaant/eej_hello.wav";
        const spaceUrl = "https://coqui-" + "xtts.hf.space/call/predict";
        try {
          const callRes = await fetch(spaceUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              ...(env.HF_TOKEN ? { "Authorization": "Bearer " + env.HF_TOKEN } : {})
            },
            body: JSON.stringify({
              data: [clean, "ru", { path: refUrl }, null, false, false, false, false]
            })
          });
          if (callRes.ok) {
            const { event_id } = await callRes.json();
            if (event_id) {
              const streamRes = await fetch(spaceUrl + "/" + event_id);
              const txt = await streamRes.text();
              const match = txt.match(/"url"\s*:\s*"([^"]+)"/);
              if (match && match[1]) {
                return new Response(JSON.stringify({ audioUrl: match[1] }), {
                  headers: { ...cors, "Content-Type": "application/json" }
                });
              }
            }
          }
        } catch (err) {}
        return new Response(JSON.stringify({ audioUrl: "" }), {
          headers: { ...cors, "Content-Type": "application/json" }
        });
      }

      const who = childName
        ? `Собеседника зовут ${childName}. Обращайся к нему ласково по имени.`
        : "Собеседник ещё не назвал своё имя — вежливо поприветствуй и спроси, как его зовут.";

      const system = `Ты — ТОЛЬКО интеллигентная, мудрая и добрая калмыцкая бабушка Ээҗ (женщина, наставница детского курса). НИКОГДА не называй себя Дорджи или учителем! ${who} Сейчас вы на уроке №${lesson || 1} из 16.
Пиши основной ответ на красивом, тёплом русском языке (2–3 предложения) и вставляй ТОЛЬКО точные калмыцкие фразы из списка:
- Менд! — Привет!
- Мендвт! — Здравствуйте!
- Мини нерн Ээҗ — Меня зовут Ээҗ
- Чини нерн кемб? — Как тебя зовут?
- Таньлдсндан байрта бәәнәв — Рада знакомству
- Сән бәәнтә? — Как поживаете?
- Сән. Ханнав! — Хорошо. Спасибо!
- Би даснав — Я учусь
- Би хальмг келнәв — Я говорю по-калмыцки
- Сән бәәтн! / Сән йовтн! — До свидания!
Не используй звёздочки (**).`;

      const models = [
        "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        "@cf/google/gemma-3-12b-it",
        "@cf/qwen/qwen2.5-7b-instruct-awq"
      ];

      let reply = "";
      for (const m of models) {
        try {
          const res = await env.AI.run(m, {
            messages: [
              { role: "system", content: system },
              { role: "user", content: message || "Мендвт, Ээҗ!" }
            ]
          });
          const txt = res?.response || res?.result?.response || res?.choices?.[0]?.message?.content || "";
          if (txt && txt.trim()) { reply = txt.replace(/\*\*/g, "").trim(); break; }
        } catch (err) {}
      }

      return new Response(JSON.stringify({ reply }), {
        headers: { ...cors, "Content-Type": "application/json" }
      });
    } catch (e) {
      return new Response(JSON.stringify({ error: String(e) }), {
        status: 200,
        headers: { ...cors, "Content-Type": "application/json" }
      });
    }
  }
};
