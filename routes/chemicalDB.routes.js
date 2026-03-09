const express = require("express");
const router = express.Router();
const pool = require("../db");

/* GET ALL CHEMICALS */

router.get("/", async (req,res)=>{

try{

const [rows] = await pool.query(
"SELECT * FROM aroma_chemical_db ORDER BY created_at DESC"
);

res.json(rows);

}catch(err){

console.error(err);
res.status(500).json({error:"Failed fetching chemicals"});

}

});


/* SAVE CHEMICAL */

router.post("/", async (req,res)=>{

try{

const {
name,
cas_number,
fragrance_family,
molecular_formula,
molecular_weight,
organoleptic_properties,
odor_strength,
odor_profile,
typical_usage,
natural_occurrence
} = req.body;

await pool.query(

`INSERT INTO aroma_chemical_db
(name,cas_number,fragrance_family,molecular_formula,molecular_weight,
organoleptic_properties,odor_strength,odor_profile,typical_usage,natural_occurrence)
VALUES (?,?,?,?,?,?,?,?,?,?)`,

[
name,
cas_number,
fragrance_family,
molecular_formula,
molecular_weight,
organoleptic_properties,
odor_strength,
odor_profile,
typical_usage,
natural_occurrence
]

);

res.json({success:true});

}catch(err){

console.error(err);
res.status(500).json({error:"Failed saving chemical"});

}

});

module.exports = router;