const router = require("express").Router();
const controller = require("../controllers/sessionController");
const auth = require("../middleware/auth");
const validate = require("../middleware/validate");
const { aiLimiter } = require("../middleware/rateLimit");
const schemas = require("../validators");

router.use(auth);

router.get("/", controller.list);
router.post("/", aiLimiter, validate(schemas.createSession), controller.create);
router.get("/stats", controller.stats); // must stay above "/:id"
router.get("/:id", controller.getOne);
router.post("/:id/answers", aiLimiter, validate(schemas.answer), controller.answer);
router.post("/:id/complete", controller.complete);
router.delete("/:id", controller.remove);

module.exports = router;
