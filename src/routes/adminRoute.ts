import express from "express"
import { actualizarHorarios, crearExcepcion, eliminarExcepcion, obtenerConfiguracion, crearFuncionario, listarFuncionarios, editarFuncionario, eliminarFuncionario, obtenerDatosLocal, actualizarDatosLocal, obtenerResumenInicio, obtenerEstadisticas, obtenerTotem, generarCodigoTotem, cancelarCodigoTotem } from '../controllers/adminController';
import { verificarToken, verificarRol, exigirCredencialesCambiadas } from "../middlewares/authMiddleware";

const router: express.Router = express.Router();

router.use(verificarToken, verificarRol(["ADMIN"]), exigirCredencialesCambiadas);

router.put("/horarios", verificarToken, verificarRol(["ADMIN"]), actualizarHorarios)
router.post("/excepciones", verificarToken, verificarRol(["ADMIN"]), crearExcepcion)
router.delete("/excepciones/:id", verificarToken, verificarRol(["ADMIN"]), eliminarExcepcion)
router.get("/horarios", verificarToken, verificarRol(["ADMIN"]), obtenerConfiguracion)
router.get("/funcionarios", verificarToken, verificarRol(["ADMIN"]), listarFuncionarios)
router.post("/funcionarios", verificarToken, verificarRol(["ADMIN"]), crearFuncionario)
router.put("/funcionarios/:id", verificarToken, verificarRol(["ADMIN"]), editarFuncionario)
router.delete("/funcionarios/:id", verificarToken, verificarRol(["ADMIN"]), eliminarFuncionario)
router.get("/local", verificarToken, verificarRol(["ADMIN"]), obtenerDatosLocal);
router.put("/local", verificarToken, verificarRol(["ADMIN"]), actualizarDatosLocal);

router.get("/inicio", verificarToken, verificarRol(["ADMIN"]), obtenerResumenInicio)
router.get("/estadisticas", verificarToken, verificarRol(["ADMIN"]), obtenerEstadisticas)
router.get("/totem", verificarToken, verificarRol(["ADMIN"]), obtenerTotem)
router.post("/totem/codigo", verificarToken, verificarRol(["ADMIN"]), generarCodigoTotem)
router.delete("/totem/codigo", verificarToken, verificarRol(["ADMIN"]), cancelarCodigoTotem)
export default router;