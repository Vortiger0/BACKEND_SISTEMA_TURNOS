import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../app";
import { prisma } from "../prisma";
import { config } from "../config";

// Igual que en funcionario.test.ts: se reemplaza el socket por uno falso porque en los tests no se levanta el servidor
vi.mock("../socket", () => ({
    io: { emit: vi.fn() },
    initSocket: vi.fn(),
}));

describe("llamar al próximo con varias cajas a la vez", () => {
    it("tres cajas piden siguiente al mismo tiempo y cada una recibe un turno distinto", async () => {
        const sufijo = Date.now();
        let sucursalId: number | undefined;
        const usuariosIds: number[] = [];

        try {
            const sucursal = await prisma.sucursal.create({
                data: {
                    nombre: `Sucursal concurrencia ${sufijo}`,
                    organismo: "TESTING",
                    direccion: "N/A",
                    latitud: 0,
                    longitud: 0,
                    telefono: "0000-0000",
                    margenCorte: 15,
                    umbralPocoOcupado: 5,
                    umbralOcupado: 15,
                    cantidadCajas: 3,
                },
            });
            sucursalId = sucursal.id;

            const hoy = new Date();
            hoy.setHours(0, 0, 0, 0);

            // Tres turnos en espera
            for (const numero of [1, 2, 3]) {
                await prisma.turno.create({
                    data: { numero, estado: "ACTIVO", fecha: hoy, sucursalId: sucursal.id },
                });
            }

            // Tres funcionarios (cajas 1, 2 y 3) de la misma sucursal, cada uno con su token
            const tokens: string[] = [];
            for (let caja = 1; caja <= 3; caja++) {
                const usuario = await prisma.usuario.create({
                    data: {
                        nombreCompleto: `Funcionario concurrencia ${caja}`,
                        contrasena: "no-se-usa-en-este-test",
                        rol: "FUNCIONARIO",
                    },
                });
                usuariosIds.push(usuario.id);

                await prisma.funcionario.create({
                    data: {
                        id: usuario.id,
                        nombreUsuario: `func_conc_${sufijo}_${caja}`,
                        numeroCaja: caja,
                        sucursalId: sucursal.id,
                    },
                });

                tokens.push(jwt.sign({ id: usuario.id, rol: "FUNCIONARIO" }, config.jwtSecret, { expiresIn: "5m" }));
            }

            // Las tres cajas piden siguiente a la vez
            const respuestas = await Promise.all(
                tokens.map((token) =>
                    request(app)
                        .post("/api/funcionario/siguiente")
                        .set("Authorization", `Bearer ${token}`)
                )
            );

            const estados = respuestas.map((r) => r.status);
            const numeros = respuestas.map((r) => r.body.numero);

            expect(estados.every((e) => e === 200), `estados: ${estados}`).toBe(true);
            expect(new Set(numeros).size, `números llamados: ${numeros}`).toBe(3);
        } finally {
            // Limpieza (orden por FK: turnos -> funcionarios -> usuarios -> sucursal)
            if (sucursalId !== undefined) {
                await prisma.turno.deleteMany({ where: { sucursalId } });
            }
            if (usuariosIds.length > 0) {
                await prisma.funcionario.deleteMany({ where: { id: { in: usuariosIds } } });
                await prisma.usuario.deleteMany({ where: { id: { in: usuariosIds } } });
            }
            if (sucursalId !== undefined) {
                await prisma.sucursal.deleteMany({ where: { id: sucursalId } });
            }
        }
    });
});