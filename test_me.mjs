const { verify } = require("jsonwebtoken");
console.log(verify("some_token", "sycon-energy-jwt-secret-change-in-production"));
