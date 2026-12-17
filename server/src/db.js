const { PrismaClient } = require("@prisma/client");
const { applyLemaSchema } = require("./neon-schema");

applyLemaSchema();

const prisma = new PrismaClient();

module.exports = { prisma };
