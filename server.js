const http = require("http");
const fs = require("fs");
const https = require("https");
const path = require("path");

const PORT = process.env.PORT || 3000;
const API_URL = "https://api.dictionaryapi.dev/api/v2/entries/en/";

const server = http.createServer((req, res) => {

    // Serve HTML
    if (req.url === "/" && req.method === "GET") {

        const filePath = path.join(__dirname, "public", "index.html");

        fs.readFile(filePath, (error, data) => {

            if (error) {
                res.writeHead(500);
                res.end("Error loading HTML.");
                return;
            }

            res.writeHead(200, {
                "Content-Type": "text/html"
            });

            res.end(data);
        });

    }

    // Serve CSS
    else if (req.url === "/style.css" && req.method === "GET") {

        const filePath = path.join(__dirname, "public", "style.css");

        fs.readFile(filePath, (error, data) => {

            if (error) {
                res.writeHead(404);
                res.end("CSS file not found.");
                return;
            }

            res.writeHead(200, {
                "Content-Type": "text/css"
            });

            res.end(data);
        });

    }

    // Search Dictionary API
    else if (req.url.startsWith("/search") && req.method === "GET") {

        const url = new URL(req.url, `http://localhost:${PORT}`);

        const word = url.searchParams.get("word");

        if (!word) {
            res.writeHead(400);
            res.end("Please enter a word.");
            return;
        }

        const apiUrl = API_URL + encodeURIComponent(word);

        https.get(apiUrl, (apiRes) => {

            let data = "";

            apiRes.on("data", (chunk) => {
                data += chunk;
            });

            apiRes.on("end", () => {

                // Word not found
                if (apiRes.statusCode !== 200) {

                    res.writeHead(404, {
                        "Content-Type": "text/html"
                    });

                    res.end(`
                        <!DOCTYPE html>

                        <html>

                        <head>

                            <meta charset="UTF-8">

                            <meta name="viewport"
                                  content="width=device-width, initial-scale=1.0">

                            <title>Word Not Found</title>

                            <link rel="stylesheet" href="/style.css">

                        </head>

                        <body>

                            <div class="container">

                                <h1>Word Not Found</h1>

                                <p class="subtitle">
                                    Sorry, "${word}" was not found.
                                </p>

                                <a href="/" class="try-again">
                                    ← Try Again
                                </a>

                            </div>

                        </body>

                        </html>
                    `);

                    return;
                }

                // Convert API response to JavaScript object
                const dictionary = JSON.parse(data);

                const entry = dictionary[0];

                let meanings = "";

                // Get meanings
                entry.meanings.forEach((meaning) => {

                    meanings += `
                        <div class="meaning">

                            <strong>
                                ${meaning.partOfSpeech}
                            </strong>

                            <ul>

                                ${meaning.definitions.map((definition) => `

                                    <li>

                                        ${definition.definition}

                                        ${
                                            definition.example
                                            ? `
                                                <p class="example">
                                                    Example:
                                                    "${definition.example}"
                                                </p>
                                              `
                                            : ""
                                        }

                                    </li>

                                `).join("")}

                            </ul>

                        </div>
                    `;
                });

                // Display result
                res.writeHead(200, {
                    "Content-Type": "text/html"
                });

                res.end(`
                    <!DOCTYPE html>

                    <html>

                    <head>

                        <meta charset="UTF-8">

                        <meta name="viewport"
                              content="width=device-width, initial-scale=1.0">

                        <title>${entry.word} - Dictionary</title>

                        <link rel="stylesheet" href="/style.css">

                    </head>

                    <body>

                        <div class="container">

                            <form action="/search" method="GET">

                                <input
                                    type="text"
                                    name="word"
                                    placeholder="Search another word..."
                                    required
                                >

                                <button type="submit">
                                    Search
                                </button>

                            </form>

                            <h1>
                                ${entry.word}
                            </h1>

                            <p class="subtitle">
                                ${entry.phonetic || "No pronunciation available"}
                            </p>

                            ${meanings}

                            <a href="/" class="try-again">
                                ← Back to Dictionary
                            </a>

                        </div>

                    </body>

                    </html>
                `);
            });

        }).on("error", () => {

            res.writeHead(500, {
                "Content-Type": "text/plain"
            });

            res.end("Error connecting to Dictionary API.");

        });

    }

    // Page not found
    else {

        res.writeHead(404, {
            "Content-Type": "text/plain"
        });

        res.end("Page not found.");

    }

});

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});