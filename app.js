const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

const app = express();

app.use(express.urlencoded({ extended: true }));
app.use("/recibos", express.static(path.join(__dirname, "recibos")));
app.use(express.static(path.join(__dirname, "public")));
app.set("view engine", "ejs");

const db = new sqlite3.Database("database.db");

db.run(`
CREATE TABLE IF NOT EXISTS recibos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente TEXT,
    valor REAL,
    descricao TEXT,
    data TEXT
)
`);

app.get("/", (req, res) => {
    res.render("index");
});

app.post("/gerar", (req, res) => {

    const { cliente, valor, descricao } = req.body;

    const data = new Date().toLocaleDateString("pt-BR");

    db.run(
        `INSERT INTO recibos (cliente, valor, descricao, data)
         VALUES (?, ?, ?, ?)`,
        [cliente, valor, descricao, data],
        function(err){

            if(err){
                return res.send("Erro");
            }

            const id = this.lastID;

            const doc = new PDFDocument();

            const filePath = path.join(__dirname, "recibos", `recibo-${id}.pdf`);

            doc.pipe(fs.createWriteStream(filePath));

            doc.fontSize(22).text("RECIBO", {
                align: "center"
            });

            doc.moveDown();

            doc.fontSize(14).text(`Recibo Nº: ${id}`);
            doc.text(`Cliente: ${cliente}`);
            doc.text(`Valor: R$ ${valor}`);
            doc.text(`Descrição: ${descricao}`);
            doc.text(`Data: ${data}`);

            doc.end();

            res.redirect("/historico");
        }
    );
});

app.get("/historico", (req, res) => {

    db.all("SELECT * FROM recibos ORDER BY id DESC", [], (err, rows) => {

        res.render("historico", {
            recibos: rows
        });

    });

});

app.get("/deletar/:id", (req, res) => {

    const id = req.params.id;

    const filePath = path.join(__dirname, "recibos", `recibo-${id}.pdf`);

    db.run(
        "DELETE FROM recibos WHERE id = ?",
        [id],
        (err) => {

            if(err){
                return res.send("Erro ao deletar");
            }

            if(fs.existsSync(filePath)){
                fs.unlinkSync(filePath);
            }

            res.redirect("/historico");

        }
    );

});

app.listen(3000, () => {
    console.log("Servidor rodando");
});