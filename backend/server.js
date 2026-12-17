
require("dotenv").config();

const app = require("./app");

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log("-----------------------------------");
    console.log("   BERAM DISPATCH BACKEND");
    console.log("-----------------------------------");
    console.log(`Server running on port ${PORT}`);
    console.log(`URL: http://localhost:${PORT}`);
    console.log("-----------------------------------");
});

