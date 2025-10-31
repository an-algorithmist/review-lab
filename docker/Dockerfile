FROM node:18-bullseye

# Set environment variables
ENV DEBIAN_FRONTEND=noninteractive

# Update package lists
RUN apt-get update && apt-get upgrade -y

# Install Java and Maven first, then set environment variables
RUN apt-get install -y \
    openjdk-17-jdk \
    openjdk-17-jre \
    maven \
    gradle

# Set Java and Maven environment variables after installation
ENV JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64 \
    MAVEN_HOME=/usr/share/maven \
    PATH=$PATH:/usr/lib/jvm/java-17-openjdk-amd64/bin:/usr/share/maven/bin

# Update package lists
RUN apt-get update && apt-get upgrade -y

# ============================================
# C/C++ Development Tools
# ============================================
RUN apt-get install -y \
    build-essential \
    gcc \
    g++ \
    gdb \
    cmake \
    make \
    valgrind

# ============================================
# Python Development Environment
# ============================================
RUN apt-get install -y \
    python3 \
    python3-pip \
    python3-dev \
    python3-venv \
    python-is-python3

# Install common Python packages
RUN pip3 install --no-cache-dir \
    numpy \
    pandas \
    matplotlib \
    scipy \
    requests \
    flask \
    django \
    fastapi \
    pytest \
    pylint \
    black

# ============================================
# Node.js & MERN/MEAN Stack Tools
# ============================================
# Node.js 18 is already installed from base image
# Yarn is pre-installed in node:18-bullseye base image
# Install global npm packages for MERN/MEAN development
RUN npm install -g \
    pnpm \
    typescript \
    ts-node \
    nodemon \
    pm2 \
    @angular/cli \
    @nestjs/cli \
    express-generator \
    eslint \
    prettier

# ============================================
# Database Clients
# ============================================
RUN apt-get install -y \
    postgresql-client \
    default-mysql-client \
    redis-tools \
    sqlite3

# MongoDB client tools (installed via wget)
RUN wget -qO - https://www.mongodb.org/static/pgp/server-6.0.asc | apt-key add - && \
    echo "deb http://repo.mongodb.org/apt/debian bullseye/mongodb-org/6.0 main" | tee /etc/apt/sources.list.d/mongodb-org-6.0.list && \
    apt-get update && \
    apt-get install -y mongodb-mongosh mongodb-database-tools

# ============================================
# Essential Development Tools
# ============================================
RUN apt-get install -y \
    git \
    curl \
    wget \
    vim \
    nano \
    zip \
    unzip \
    tar \
    jq \
    openssl \
    ca-certificates \
    gnupg \
    lsb-release \
    procps \
    net-tools \
    iputils-ping \
    telnet \
    ssh

# ============================================
# Additional Programming Languages
# ============================================
# Go language
RUN apt-get install -y golang-go

# Ruby
RUN apt-get install -y ruby-full

# Rust (via rustup)
RUN curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y
ENV PATH="/root/.cargo/bin:${PATH}"

# ============================================
# Version Control & CI/CD Tools
# ============================================
RUN apt-get install -y \
    git-lfs \
    subversion

# ============================================
# Docker CLI (optional for Docker-in-Docker)
# ============================================
# Uncomment if you need Docker inside the container
# RUN curl -fsSL https://download.docker.com/linux/debian/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg && \
#     echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/debian $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null && \
#     apt-get update && apt-get install -y docker-ce-cli

# ============================================
# Clean up
# ============================================
RUN apt-get autoremove -y && \
    apt-get clean && \
    rm -rf /var/lib/apt/lists/* /tmp/* /var/tmp/*

# ============================================
# Set working directory
# ============================================
WORKDIR /app

# Create a non-root user for development (optional but recommended)
RUN useradd -m -s /bin/bash devuser && \
    chown -R devuser:devuser /app

# Expose common development ports
# React (3000), Next.js (3000), Express (3001, 5000, 8000, 8080)
# Angular (4200), Vue CLI (8080), Vite (5173, 5174)
# Python Flask (5000), Django (8000), FastAPI (8000)
# Spring Boot (8080, 9000), Other (3001, 8081, 9000)
EXPOSE 3000 3001 4200 5000 5173 5174 8000 8080 8081 9000

# Default command
CMD ["/bin/bash"]