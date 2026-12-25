import express from "express";
import fs from "node:fs";

const cacheRouter = express.Router();

cacheRouter.get(/^\/origin\/[a-zA-Z0-9]+\/[0-9]+\/H\.Cache\.bin.*$/, (_req, res) => {
    res.sendFile(`static/data/H.Cache.bin`, { root: "./" });
});

const strippedAssetsDir = fs.existsSync("static/data/0") ? "static/data/0" : "static/data/stripped-assets";

cacheRouter.get(/^\/[0-9A-F](?:_[a-z]{2})?\/.+!.+$/, (req, res) => {
    res.sendFile(req.path, { root: strippedAssetsDir }, (err?: Error) => err && res.status(404).end());
});

// routes for android and possibly other non-PC platforms
cacheRouter.get(/^\/origin\/[a-zA-Z0-9]+\/index\.txt\.lzma.*$/, (_, res) => {
    res.sendFile(`static/data/content/index.txt.lzma`, { root: "./" });
});

cacheRouter.get(/^\/[0-9]+\/H\.Cache\.bin.*$/, (_req, res) => {
    res.sendFile(`static/data/H.Cache.bin`, { root: "./" });
});

cacheRouter.get(/^(\/\/|\/)(SplitCaches|Lotus|Tools|7|7_en)\/.*$/, (req, res) => {
    res.sendFile(
        req.path.replaceAll("//", "/"),
        { root: "static/data/content" },
        (err?: Error) => err && res.status(404).end()
    );
});

export { cacheRouter };
