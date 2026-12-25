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

      if (tts && env.HF_TOKEN) {
        const clean = String(tts).replace(/[*#_`~👵🏻🎙🔊]/g, "").slice(0, 350);
        const hfUrl = "https://router." + "huggingface.co/hf-inference/models/facebook/mms-tts-rus";
        const hfRes = await fetch(hfUrl, {
          method: "POST",
          headers: {
            "Authorization": "Bearer " + env.HF_TOKEN,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ inputs: clean })
        });
        if (hfRes.ok) {
          const buf = await hfRes.arrayBuffer();
          const bytes = new Uint8Array(buf);
          let bin = "";
          for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
          return new Response(JSON.stringify({ audio: btoa(bin) }), {
            headers: { ...cors, "Content-Type": "application/json" }
          });
        }
        return new Response(JSON.stringify({ audio: "" }), { headers: { ...cors, "Content-Type": "application/json" } });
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
