const jwt = require("jsonwebtoken");

// Guard 1: is the user logged in?
function protect(req, res, next) {
  // the token arrives in the header like this: "Authorization: Bearer <token>"
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Not logged in" });
  }

  const token = authHeader.split(" ")[1]; // take only the token part

  try {
    // check the stamp using our secret; this gives back { id, role }
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    req.user = decoded; // save it so later functions know who the user is
    next(); // let the request continue
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// Guard 2: does the user have the right role?
// usage: authorizeRoles("agent", "admin")
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission" });
    }
    next();
  };
}

module.exports = { protect, authorizeRoles };