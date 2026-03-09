const express = require("express");
const router = express.Router();
const pool = require("../db");
const OpenAI = require("openai");

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

router.post("/", async (req, res) => {

  try {

    const { description } = req.body;

    if(!description){
      return res.status(400).json({error:"Description required"});
    }

    // STEP 1: split user keywords
    const keywords = description.split(" ");

    // STEP 2: search aroma chemicals
    const sql = `
      SELECT name, smell_description
      FROM aroma_chemicals
      WHERE ${keywords.map(()=>`smell_description LIKE ?`).join(" OR ")}
    `;

    const values = keywords.map(k => `%${k}%`);

    const [chemicals] = await pool.query(sql, values);

    const chemicalList = chemicals.map(c => c.name).join(", ");

    if(!chemicalList){
      return res.json({message:"No matching chemicals found"});
    }

    // STEP 3: Ask ChatGPT
    const prompt = `
User wants perfume: ${description}

Available aroma chemicals:
${chemicalList}

Create a perfume formula using ONLY these chemicals.

Return JSON format:

{
"top":[{"name":"","ml":0}],
"heart":[{"name":"","ml":0}],
"base":[{"name":"","ml":0}]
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

  } catch (error) {

    console.error(error);
    res.status(500).json({error:"AI generation failed"});

  }

});

module.exports = router;