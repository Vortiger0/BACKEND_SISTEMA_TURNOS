import "dotenv/config";

//si falta el secreto de las sesiones o es muy corto, el servidor no arranca
const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret || jwtSecret.length < 32) {
    throw new Error("JWT_SECRET falta o tiene menos de 32 caracteres");
}

export const config = {
    puerto: Number(process.env.PUERTO ?? 3000),
    jwtSecret,
    frontendUrl: process.env.FRONTEND_URL
}