const jwt = require("jsonwebtoken");

function auth(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Token nao informado."
    });
  }

  const token = header.substring(7);

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Token invalido ou expirado."
    });
  }
}

function roles(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.tipo)) {
      return res.status(403).json({
        message: "Acesso negado."
      });
    }

    next();
  };
}

module.exports = {
  auth,
  roles
};
