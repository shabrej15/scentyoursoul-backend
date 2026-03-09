import express from "express";
import OpenAI from "openai";
import db from "../db.js";

const router = express.Router();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

router.post("/", async (req, res) => {

  try {

    const { description } = req.body;

    /* STEP 1 — find matching chemicals */

    const keywords = description.split(" ");

    const sql = `
    SELECT name, smell_description
    FROM aroma_chemicals
    WHERE ${keywords.map(()=>`smell_description LIKE ?`).join(" OR ")}
    `;

    const values = keywords.map(k=>`%${k}%`);

    const [chemicals] = await db.query(sql, values);

    const chemicalList = chemicals.map(c=>c.name).join(", ");

    /* STEP 2 — ask AI */

    const prompt = `
User wants perfume: ${description}

Available chemicals:
${chemicalList}

Create perfume formula using ONLY these chemicals.

Return JSON like:

{
top:[{name:"",ml:0}],
heart:[{name:"",ml:0}],
base:[{name:"",ml:0}]
}
`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "user", content: prompt }
      ]
    });

    const aiResponse = completion.choices[0].message.content;

    res.json(JSON.parse(aiResponse));

  } catch (err) {

    console.error(err);
    res.status(500).json({error:"AI failed"});

  }

});

export default router;