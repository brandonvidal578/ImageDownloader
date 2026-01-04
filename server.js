const express = require("express");
const fs = require("fs");
const csv = require("csv-parser");
const axios = require("axios");
const JSZip = require("jszip");

const app = express();
const PORT = 3000;

function limpiarNombre(nombre) {
  return nombre
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .replace(/\s+/g, "_");
}

app.get("/descargar", async (req, res) => {
  const csvPath = "uploads/datos.csv";

  if (!fs.existsSync(csvPath)) {
    return res.status(400).send("Coloca tu CSV en uploads/datos.csv");
  }

  const zip = new JSZip();
  const folder = zip.folder("fotos");

  const filas = [];

  fs.createReadStream(csvPath)
    .pipe(csv())
    .on("data", (row) => filas.push(row))
    .on("end", async () => {
      for (const row of filas) {
        try {
          const url = row["FOTO"];
          const id = row["IDENTIFICACION"];
          const nombre = row["Nombre Completo"];

          const response = await axios.get(url, {
            responseType: "arraybuffer"
          });

          const ext = response.headers["content-type"].split("/")[1] || "jpg";
          const safe = limpiarNombre(nombre);
          const filename = `${id}-${safe}.${ext}`;

          folder.file(filename, response.data);

          console.log("Descargado:", filename);
        } catch (e) {
          console.log("Error con:", row["Nombre Completo"]);
        }
      }

      const zipData = await zip.generateAsync({ type: "nodebuffer" });

      res.setHeader("Content-Disposition", "attachment; filename=fotos.zip");
      res.setHeader("Content-Type", "application/zip");
      res.send(zipData);
    });
});

app.listen(PORT, () => {
  console.log("Servidor listo en http://localhost:3000/descargar");
});
