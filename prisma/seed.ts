import { PrismaClient, SubmissionStatus, ReactionType, ProjectMemberRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // ─── Users ───
  const alice = await prisma.user.upsert({
    where: { username: "alice-dev" },
    update: {},
    create: {
      githubId: 100001,
      username: "alice-dev",
      name: "Alice Johnson",
      email: "alice@example.com",
      avatarUrl: "https://avatars.githubusercontent.com/u/100001",
      bio: "Full-stack developer passionate about clean code and open source.",
      reputation: 120,
    },
  });

  const bob = await prisma.user.upsert({
    where: { username: "bob-coder" },
    update: {},
    create: {
      githubId: 100002,
      username: "bob-coder",
      name: "Bob Smith",
      email: "bob@example.com",
      avatarUrl: "https://avatars.githubusercontent.com/u/100002",
      bio: "Backend engineer who loves Rust and Go.",
      reputation: 45,
    },
  });

  const carol = await prisma.user.upsert({
    where: { username: "carol-eng" },
    update: {},
    create: {
      githubId: 100003,
      username: "carol-eng",
      name: "Carol Williams",
      email: "carol@example.com",
      avatarUrl: "https://avatars.githubusercontent.com/u/100003",
      bio: "Frontend specialist with an eye for design systems.",
      reputation: 75,
    },
  });

  // ─── Tags ───
  const tagAlgorithm = await prisma.tag.upsert({
    where: { name: "algorithm" },
    update: {},
    create: { name: "algorithm" },
  });

  const tagWebDev = await prisma.tag.upsert({
    where: { name: "web-dev" },
    update: {},
    create: { name: "web-dev" },
  });

  const tagAPI = await prisma.tag.upsert({
    where: { name: "api" },
    update: {},
    create: { name: "api" },
  });

  const tagDatabase = await prisma.tag.upsert({
    where: { name: "database" },
    update: {},
    create: { name: "database" },
  });

  const tagTesting = await prisma.tag.upsert({
    where: { name: "testing" },
    update: {},
    create: { name: "testing" },
  });

  // ─── Submissions ───
  const sub1 = await prisma.submission.create({
    data: {
      title: "Binary Search Implementation",
      description: "Classic binary search with edge case handling. Looking for feedback on readability.",
      code: `function binarySearch(arr: number[], target: number): number {
  let left = 0;
  let right = arr.length - 1;

  while (left <= right) {
    const mid = Math.floor((left + right) / 2);
    if (arr[mid] === target) return mid;
    if (arr[mid] < target) left = mid + 1;
    else right = mid - 1;
  }

  return -1;
}`,
      language: "typescript",
      status: SubmissionStatus.OPEN,
      authorId: alice.id,
      tags: { connect: [{ id: tagAlgorithm.id }] },
    },
  });

  const sub2 = await prisma.submission.create({
    data: {
      title: "Express REST API Router",
      description: "Setting up a modular router for a REST API. Is this the right pattern?",
      code: `from flask import Flask, jsonify, request

app = Flask(__name__)

tasks = []

@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    return jsonify(tasks)

@app.route("/api/tasks", methods=["POST"])
def create_task():
    data = request.get_json()
    task = {"id": len(tasks) + 1, "title": data["title"], "done": False}
    tasks.append(task)
    return jsonify(task), 201

if __name__ == "__main__":
    app.run(debug=True)`,
      language: "python",
      status: SubmissionStatus.IN_REVIEW,
      authorId: bob.id,
      tags: { connect: [{ id: tagAPI.id }, { id: tagWebDev.id }] },
    },
  });

  const sub3 = await prisma.submission.create({
    data: {
      title: "React Custom Hook — useDebounce",
      description: "Custom debounce hook for search inputs. Any performance concerns?",
      code: `import { useState, useEffect } from "react";

export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(handler);
  }, [value, delay]);

  return debouncedValue;
}`,
      language: "typescript",
      status: SubmissionStatus.RESOLVED,
      authorId: carol.id,
      aiAnalysis: "The hook implementation is clean and follows React best practices. Consider adding a leading option for immediate first execution.",
      aiAnalyzedAt: new Date(),
      tags: { connect: [{ id: tagWebDev.id }] },
    },
  });

  const sub4 = await prisma.submission.create({
    data: {
      title: "Go HTTP Server with Middleware",
      description: "Basic HTTP server with logging middleware. Feedback on error handling appreciated.",
      code: `package main

import (
    "fmt"
    "log"
    "net/http"
    "time"
)

func loggingMiddleware(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        start := time.Now()
        next.ServeHTTP(w, r)
        log.Printf("%s %s %v", r.Method, r.URL.Path, time.Since(start))
    })
}

func helloHandler(w http.ResponseWriter, r *http.Request) {
    fmt.Fprintln(w, "Hello, World!")
}

func main() {
    mux := http.NewServeMux()
    mux.HandleFunc("/", helloHandler)

    server := &http.Server{
        Addr:    ":8080",
        Handler: loggingMiddleware(mux),
    }

    log.Println("Server starting on :8080")
    log.Fatal(server.ListenAndServe())
}`,
      language: "go",
      status: SubmissionStatus.OPEN,
      authorId: alice.id,
      tags: { connect: [{ id: tagAPI.id }] },
    },
  });

  const sub5 = await prisma.submission.create({
    data: {
      title: "SQL Query Optimization",
      description: "This query runs slow on large datasets. How can I optimize it?",
      code: `SELECT
  u.username,
  COUNT(o.id) AS total_orders,
  SUM(o.amount) AS total_spent,
  AVG(o.amount) AS avg_order_value
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
WHERE o.created_at >= NOW() - INTERVAL '30 days'
GROUP BY u.id, u.username
HAVING COUNT(o.id) > 5
ORDER BY total_spent DESC
LIMIT 100;`,
      language: "sql",
      status: SubmissionStatus.OPEN,
      authorId: bob.id,
      tags: { connect: [{ id: tagDatabase.id }] },
    },
  });

  // ─── Comments ───
  const comment1 = await prisma.comment.create({
    data: {
      body: "Consider using `>>>` (unsigned right shift) instead of `Math.floor` for the midpoint calculation to avoid potential integer overflow.",
      lineStart: 6,
      lineEnd: 6,
      authorId: bob.id,
      submissionId: sub1.id,
    },
  });

  await prisma.comment.create({
    data: {
      body: "Good point! Although in JavaScript/TypeScript, numbers are floats so overflow isn't really an issue. But `>>>` is still cleaner.",
      authorId: alice.id,
      submissionId: sub1.id,
      parentId: comment1.id,
    },
  });

  await prisma.comment.create({
    data: {
      body: "You should add input validation — what happens if `tasks` list grows very large? Consider using a database.",
      lineStart: 13,
      lineEnd: 16,
      authorId: carol.id,
      submissionId: sub2.id,
    },
  });

  await prisma.comment.create({
    data: {
      body: "Great hook! I'd suggest also adding a `maxWait` option for cases where you need a guaranteed maximum delay.",
      authorId: alice.id,
      submissionId: sub3.id,
      isResolved: true,
    },
  });

  await prisma.comment.create({
    data: {
      body: "The LEFT JOIN with a WHERE clause on the joined table effectively turns it into an INNER JOIN. Move the date filter to the ON clause or use an INNER JOIN explicitly.",
      lineStart: 6,
      lineEnd: 7,
      authorId: carol.id,
      submissionId: sub5.id,
    },
  });

  // ─── Reactions ───
  await prisma.reaction.create({
    data: { type: ReactionType.THUMBS_UP, userId: bob.id, submissionId: sub1.id },
  });

  await prisma.reaction.create({
    data: { type: ReactionType.FIRE, userId: carol.id, submissionId: sub3.id },
  });

  await prisma.reaction.create({
    data: { type: ReactionType.EYES, userId: alice.id, submissionId: sub5.id },
  });

  await prisma.reaction.create({
    data: { type: ReactionType.HEART, userId: carol.id, commentId: comment1.id },
  });

  // ─── Projects ───
  const project1 = await prisma.project.create({
    data: {
      name: "Codeflow API",
      description: "Backend REST API for the Codeflow platform built with Node.js and Express.",
      language: "typescript",
      ownerId: alice.id,
      isPrivate: false,
    },
  });

  const project2 = await prisma.project.create({
    data: {
      name: "ML Pipeline",
      description: "Machine learning data pipeline for processing and training models.",
      language: "python",
      ownerId: alice.id,
      isPrivate: true,
    },
  });

  // ─── Project Members ───
  await prisma.projectMember.create({
    data: {
      projectId: project1.id,
      userId: alice.id,
      role: ProjectMemberRole.OWNER,
    },
  });

  await prisma.projectMember.create({
    data: {
      projectId: project1.id,
      userId: bob.id,
      role: ProjectMemberRole.REVIEWER,
    },
  });

  await prisma.projectMember.create({
    data: {
      projectId: project2.id,
      userId: alice.id,
      role: ProjectMemberRole.OWNER,
    },
  });

  // ─── Project Files ───
  const file1a = await prisma.projectFile.create({
    data: { name: "server.ts", projectId: project1.id },
  });

  const file1b = await prisma.projectFile.create({
    data: { name: "router.ts", projectId: project1.id },
  });

  const file2a = await prisma.projectFile.create({
    data: { name: "pipeline.py", projectId: project2.id },
  });

  const file2b = await prisma.projectFile.create({
    data: { name: "model.py", projectId: project2.id },
  });

  // ─── File Versions ───
  const v1_file1a = await prisma.fileVersion.create({
    data: {
      fileId: file1a.id,
      code: `import express from "express";\nconst app = express();\napp.listen(3000);`,
      note: "Initial server setup",
      authorId: alice.id,
      version: 1,
    },
  });

  await prisma.fileVersion.create({
    data: {
      fileId: file1a.id,
      code: `import express from "express";\nimport cors from "cors";\nconst app = express();\napp.use(cors());\napp.use(express.json());\napp.listen(3000, () => console.log("Running"));`,
      note: "Added CORS and JSON middleware",
      authorId: alice.id,
      version: 2,
    },
  });

  await prisma.fileVersion.create({
    data: {
      fileId: file1b.id,
      code: `import { Router } from "express";\nconst router = Router();\nrouter.get("/health", (_, res) => res.json({ ok: true }));\nexport default router;`,
      note: "Health check route",
      authorId: alice.id,
      version: 1,
    },
  });

  await prisma.fileVersion.create({
    data: {
      fileId: file1b.id,
      code: `import { Router } from "express";\nconst router = Router();\nrouter.get("/health", (_, res) => res.json({ ok: true }));\nrouter.get("/users", async (_, res) => {\n  const users = await db.user.findMany();\n  res.json(users);\n});\nexport default router;`,
      note: "Added users endpoint",
      authorId: bob.id,
      version: 2,
    },
  });

  const v1_file2a = await prisma.fileVersion.create({
    data: {
      fileId: file2a.id,
      code: `import pandas as pd\n\ndef load_data(path: str) -> pd.DataFrame:\n    return pd.read_csv(path)\n\ndef clean(df: pd.DataFrame) -> pd.DataFrame:\n    return df.dropna()`,
      note: "Basic data loading",
      authorId: alice.id,
      version: 1,
    },
  });

  await prisma.fileVersion.create({
    data: {
      fileId: file2a.id,
      code: `import pandas as pd\nfrom sklearn.preprocessing import StandardScaler\n\ndef load_data(path: str) -> pd.DataFrame:\n    return pd.read_csv(path)\n\ndef clean(df: pd.DataFrame) -> pd.DataFrame:\n    df = df.dropna()\n    scaler = StandardScaler()\n    df[df.select_dtypes(include="number").columns] = scaler.fit_transform(df.select_dtypes(include="number"))\n    return df`,
      note: "Added scaling step",
      authorId: alice.id,
      version: 2,
    },
  });

  await prisma.fileVersion.create({
    data: {
      fileId: file2b.id,
      code: `from sklearn.linear_model import LogisticRegression\n\ndef train(X, y):\n    model = LogisticRegression()\n    model.fit(X, y)\n    return model`,
      note: "Logistic regression baseline",
      authorId: alice.id,
      version: 1,
    },
  });

  await prisma.fileVersion.create({
    data: {
      fileId: file2b.id,
      code: `from sklearn.ensemble import RandomForestClassifier\nfrom sklearn.model_selection import cross_val_score\nimport numpy as np\n\ndef train(X, y, n_estimators=100):\n    model = RandomForestClassifier(n_estimators=n_estimators)\n    scores = cross_val_score(model, X, y, cv=5)\n    print(f"CV Accuracy: {np.mean(scores):.4f}")\n    model.fit(X, y)\n    return model`,
      note: "Switch to RandomForest with cross-validation",
      authorId: alice.id,
      version: 2,
    },
  });

  // ─── Comments on File Versions ───
  await prisma.comment.create({
    data: {
      body: "Consider adding error handling for the listen call — what if the port is already in use?",
      lineStart: 3,
      lineEnd: 3,
      authorId: bob.id,
      submissionId: sub1.id,
      fileVersionId: v1_file1a.id,
    },
  });

  await prisma.comment.create({
    data: {
      body: "The dropna() call might be too aggressive. Consider filling NaN with median values instead.",
      lineStart: 7,
      lineEnd: 7,
      authorId: bob.id,
      submissionId: sub1.id,
      fileVersionId: v1_file2a.id,
    },
  });

  console.log("✅ Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
