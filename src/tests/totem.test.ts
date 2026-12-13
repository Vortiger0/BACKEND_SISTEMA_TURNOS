import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "../prisma";
import request from "supertest";
import app from "../app";

describe("tótem", () => {
    let tokenAdmin = ""
    let tokenTotem = ""
    let sucursalId = 0
    let codigo = ""

    // Antes de los tests: login de admin, genera un código y activa el tótem.
    beforeAll(async () => {
        //deja al admin de testing con el cambio de credenciales ya hecho, para que el bloqueo no le corte los pedidos
        await prisma.admin.update({
            where: { nombreUsuario: process.env.ADMIN_TESTING_USERNAME as string },
            data: { debeCambiarCredenciales: false },
        })

        const loginAdmin = await request(app)
            .post("/api/auth/login")
            .send({
                identificador: process.env.ADMIN_TESTING_USERNAME,
                contrasena: process.env.ADMIN_TESTING_PASSWORD,
                esFuncionario: true,
            })
        tokenAdmin = loginAdmin.body.token

        const generado = await request(app)
            .post("/api/admin/totem/codigo")
            .set("Authorization", `Bearer ${tokenAdmin}`)
        codigo = generado.body.codigo

        const activado = await request(app)
            .post("/api/totem/activar")
            .send({ codigo })
        tokenTotem = activado.body.token
        sucursalId = activado.body.sucursalId
    })

    it("la sesión responde 200 con un tótem activo", async () => {
        const respuesta = await request(app)
            .get(`/api/totem/sesion/${sucursalId}`)
            .set("Authorization", `Bearer ${tokenTotem}`)

        expect(respuesta.status).toBe(200)
        expect(respuesta.body.sucursalId).toBe(sucursalId)
    })

    it("la sesión rechaza un pedido sin token", async () => {
        const respuesta = await request(app)
            .get(`/api/totem/sesion/${sucursalId}`)

        expect(respuesta.status).toBe(401)
    })

    it("la sesión rechaza un token de admin", async () => {
        const respuesta = await request(app)
            .get(`/api/totem/sesion/${sucursalId}`)
            .set("Authorization", `Bearer ${tokenAdmin}`)

        expect(respuesta.status).toBe(403)
    })

    it("un código ya usado no sirve de nuevo", async () => {
        const respuesta = await request(app)
            .post("/api/totem/activar")
            .send({ codigo })

        expect(respuesta.status).toBe(400)
    })

    // Va al final: generar un código nuevo corta el token que usan los tests anteriores.
    it("un tótem cortado recibe 401 TOTEM_NO_AUTORIZADO", async () => {
        await request(app)
            .post("/api/admin/totem/codigo")
            .set("Authorization", `Bearer ${tokenAdmin}`)

        const respuesta = await request(app)
            .get(`/api/totem/sesion/${sucursalId}`)
            .set("Authorization", `Bearer ${tokenTotem}`)

        expect(respuesta.status).toBe(401)
        expect(respuesta.body.codigo).toBe("TOTEM_NO_AUTORIZADO")
    })

    describe("emisión simultánea de turnos", () => {
    let tokenTotem = ""
    let sucursalId = 0
    const idsCreados: number[] = []

    //activa un tótem propio para este bloque (el del bloque anterior quedó cortado en su último test)
    beforeAll(async () => {
        const loginAdmin = await request(app)
            .post("/api/auth/login")
            .send({
                identificador: process.env.ADMIN_TESTING_USERNAME,
                contrasena: process.env.ADMIN_TESTING_PASSWORD,
                esFuncionario: true,
            })
        const tokenAdmin = loginAdmin.body.token

        const generado = await request(app)
            .post("/api/admin/totem/codigo")
            .set("Authorization", `Bearer ${tokenAdmin}`)

        const activado = await request(app)
            .post("/api/totem/activar")
            .send({ codigo: generado.body.codigo })
        tokenTotem = activado.body.token
        sucursalId = activado.body.sucursalId
    })

    //borra los turnos que creó el test para no ensuciar la base
    afterAll(async () => {
        await prisma.turno.deleteMany({ where: { id: { in: idsCreados } } })
    })

    it("10 pedidos a la vez reciben 10 números distintos", async () => {
        //se crean los 10 pedidos y se esperan juntos, así llegan prácticamente al mismo tiempo
        const respuestas = await Promise.all(
            Array.from({ length: 10 }, () =>
                request(app)
                    .post("/api/turnos")
                    .set("Authorization", `Bearer ${tokenTotem}`)
                    .send({ sucursalId })
            )
        )

        const estados = respuestas.map((r) => r.status)
        const creados = respuestas.filter((r) => r.status === 201)
        creados.forEach((r) => idsCreados.push(r.body.id))
        const numeros = creados.map((r) => r.body.numero)

        expect(estados.every((e) => e === 201), `estados recibidos: ${estados}`).toBe(true)
        expect(new Set(numeros).size, `números recibidos: ${numeros}`).toBe(numeros.length)
    })
})
})