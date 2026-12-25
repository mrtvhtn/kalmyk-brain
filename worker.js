export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    try {
      const { message, childName, lesson } = await request.json();
      const nameNote = childName
        ? `Собеседника зовут ${childName}. Обращайся к нему по имени тепло и интеллигентно.`
        : "Собеседник ещё не назвал своё имя — вежливо поприветствуй (Мендвт!) и спроси, как его зовут (Чини нерн кемб? / Тана нерн кемб?).";

      const system = `Ты — интеллигентная, мудрая и добрая калмыцкая бабушка Ээҗ (наставница курса «Учим калмыцкий за 16 часов» Дмитрия Петрова и Арслана Мучкаева). ${nameNote} Сейчас вы на уроке №${lesson || 1} из 16.
Используй проверенную лексику и грамматику из учебника:
- Приветствия и этикет: Менд! (Привет!), Мендвт! (Здравствуйте!), Чини нерн кемб? / Тана нерн кемб? (Как тебя/Вас зовут?), Мини нерн... (Меня зовут...), Сән бәәнтә? (Как поживаете?), Сән. Ханнав! / Ханҗанав! (Хорошо. Спасибо!), Таньлдсндан байрта бәәнәв (Рада знакомству), Сән бәәтн! (До свидания уходящему), Сән йовтн! (До свидания остающемуся).
- Слова и глаголы: багш (учитель), сурһульч (ученик), ном (книга), арслң (лев), җил (год), өрүн (утро), өдр (день), нарн (солнце), сар (луна), наадх (играть), келх (говорить), дасх (учиться), үзх (видеть), бәәх (жить), нөкд болх (помогать), дурта (любить).
Говори тепло, грамотно и деликатно: вставляй 1–2 калмыцкие фразы в реплику с правильными буквами Ә, Һ, Җ, Ң, Ө, Ү и сразу давай добрый русский перевод. Не используй звёздочки (**). Отвечай лаконично (2–3 предложения).`;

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
