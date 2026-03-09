const express = require("express");
const router = express.Router();
const OpenAI = require("openai");

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

router.post("/", async (req, res) => {
  try {

    const { chemical } = req.body;

    console.log("AI SEARCH:", chemical);

    const completion = await client.chat.completions.create({
      model: "gpt-4.1-mini",
      messages: [
        {
          role: "system",
          content: "You are a fragrance chemistry expert. Always reply ONLY with JSON."
        },
        {
          role: "user",
          content: `
Give fragrance chemical details for "${chemical}"

Return JSON:

{
"chemical_name":"",
"cas_number":"",
"fragrance_family":"",
"molecular_formula":"",
"molecular_weight":"",
"organoleptic_properties":"",
"odor_strength":"",
"odor_profile":"",
"typical_usage":"",
"natural_occurrence":""
}
`
        }
      ],
      temperature: 0.2
    });

    let text = completion.choices[0].message.content;

    console.log("AI RAW RESPONSE:", text);

    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    const data = JSON.parse(text);

    res.json(data);

  } catch (error) {

    console.error("AI ERROR:", error);

    res.status(500).json({
      error: "AI chemical lookup failed",
      message: error.message
    });

  }
});

module.exports = router;