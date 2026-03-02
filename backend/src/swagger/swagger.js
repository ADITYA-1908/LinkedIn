import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

const options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "LinkedIn Clone API",
            version: "1.0.0"
        },
        servers: [
            {
                url: "http://localhost:8000"
            }
        ]
    },
    apis: [
        "./src/routes/*.js",
        "./src/swagger/documents/*.js"
    ]
};

const swaggerSpec = swaggerJsdoc(options);

export { swaggerUi, swaggerSpec };