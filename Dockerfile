# ==========================================
# Stage 1: Build the application
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /app

# 1. Copy package files first for Docker layer caching
COPY package*.json ./

# 2. Install ALL dependencies (including devDependencies for building)
RUN npm ci

# 3. Copy the rest of the source code
COPY . .

# 4. Generate Prisma Client (CRITICAL: must happen before build)
RUN npx prisma generate

# 5. Build the NestJS application
RUN npm run build

# 6. DEBUG: Verify the dist folder actually exists and has main.js
RUN ls -la dist

# ==========================================
# Stage 2: Production Image
# ==========================================
FROM node:20-alpine

ENV NODE_ENV=production

# Create a non-root user for security
RUN addgroup -S appgroup && adduser -S appuser -G appgroup

WORKDIR /app

# Copy ONLY production dependencies
COPY --from=builder /app/node_modules ./node_modules

# Copy the compiled JavaScript code
COPY --from=builder /app/dist ./dist

# Copy package.json and Prisma schema (needed at runtime)
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/prisma ./prisma

# Set ownership to the non-root user
RUN chown -R appuser:appgroup /app
USER appuser

EXPOSE 3000

# Start the application
CMD ["node", "dist/src/main.js"]