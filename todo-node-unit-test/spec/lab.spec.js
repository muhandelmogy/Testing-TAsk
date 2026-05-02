const request = require("supertest");
const app = require("..");
const { clearDatabase } = require("../db.connection");

describe("lab testing:", () => {
    let testAgent = request(app);

    afterEach(async () => {
        await clearDatabase();
    });

    describe("users routes:", () => {
        it("(GET /user/search) should respond with the correct user with the name requested", async () => {
            await testAgent.post("/user/signup").send({ name: "Honda", email: "honda@test.com", password: "123" });
            let res = await testAgent.get("/user/search").query({ name: "Honda" });
            expect(res.status).toBe(200);
            expect(res.body.data.name).toBe("Honda");
        });

        it("GET /user/search with invalid name should respond with status 404 and the message", async () => {
            let res = await testAgent.get("/user/search").query({ name: "NonExistent" });
            expect(res.status).toBe(404);
            expect(res.body.message).toBe("There is no user with name: NonExistent");
        });
    });

    describe("todos routes:", () => {
        let token;
        beforeEach(async () => {
            await testAgent.post("/user/signup").send({ name: "Honda", email: "honda@test.com", password: "123" });
            let loginRes = await testAgent.post("/user/login").send({ email: "honda@test.com", password: "123" });
            token = loginRes.body.data;
        });

        it("(PATCH /todo) without title with id only should respond with res status 400 and a message", async () => {
            let res = await testAgent.patch("/todo/123456789012345678901234").set({ authorization: token }).send({});
            expect(res.status).toBe(400);
            expect(res.body.message).toBe("must provide title and id to edit todo");
        });

        it("(PATCH /todo) with id and title should respond with status 200 and the new todo", async () => {
            let todo = await testAgent.post("/todo").send({ title: "Task 1" }).set({ authorization: token });
            let id = todo.body.data._id;
            let res = await testAgent.patch("/todo/" + id).send({ title: "Updated" }).set({ authorization: token });
            expect(res.status).toBe(200);
            expect(res.body.data.title).toBe("Updated");
        });

        it("(GET /todo/user) should respond with the user's all todos", async () => {
            await testAgent.post("/todo").send({ title: "Task 1" }).set({ authorization: token });
            let res = await testAgent.get("/todo/user").set({ authorization: token });
            expect(res.status).toBe(200);
            expect(res.body.data).toBeDefined();
        });

        it("(GET /todo/user) for a user hasn't any todo, should respond with status 200 and a message", async () => {
            let res = await testAgent.get("/todo/user").set({ authorization: token });
            expect(res.status).toBe(200);
            expect(res.body.message).toBe("Couldn't find any todos for this user");
        });
    });
});