# ==========================================
# Stage 1: Build the application
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /app

# Copy package files first to leverage Docker layer caching
COPY package*.json ./

# Install ALL dependencies (including devDependencies for building)
RUN npm ci

# Copy the rest of the source code
COPY . .

# Generate Prisma Client
RUN npx prisma generate

# Build the NestJS application (compiles TS to JS in /dist)
RUN npm run build

# ==========================================
# Stage 2: Production Image
# ==========================================
FROM node:20-alpine

# Set environment variables
ENV NODE_ENV=production

# Create a non-root user for security (Best Practice)
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Copy only production dependencies from the builder stage
COPY --from=builder /app/node_modules ./node_modules

# Copy the compiled JavaScript code
COPY --from=builder /app/dist ./dist

# Copy package.json (needed for some runtime checks)
COPY --from=builder /app/package.json ./package.json

# Copy Prisma schema and generated client (needed at runtime)
COPY --from=builder /app/prisma ./prisma

# Set ownership to the non-root user
RUN chown -R appuser:appgroup /app
USER appuser

# Expose the port NestJS listens on
EXPOSE 3000

# Start the application
CMD ["node", "dist/main.js"]