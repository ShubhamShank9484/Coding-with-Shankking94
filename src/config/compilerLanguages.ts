// ============================================================================
// MODULE 8: Central Compiler Languages & Normalization Mapping
// Coding with Shankking94 Educational Platform
// Provider: OneCompiler Official Free Embed Editor
// ============================================================================

import { CompilerLanguage } from '@/types/compiler';

/**
 * 12 Featured Primary Languages for fast one-click access
 */
export const FEATURED_LANGUAGES: CompilerLanguage[] = [
  {
    id: 'java',
    name: 'Java',
    category: 'popular',
    extension: '.java',
    defaultFileName: 'Main.java',
    highlightLang: 'java',
    versionDisplay: 'Java 17/21',
    badgeColor: '#ea580c',
    starterCode: `// Coding with Shankking94 - Online Java Compiler
public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, World from Java!");
        
        // Example: Calculate sum of first 5 natural numbers
        int n = 5;
        int sum = n * (n + 1) / 2;
        System.out.println("Sum of first " + n + " natural numbers = " + sum);
    }
}
`,
  },
  {
    id: 'python',
    name: 'Python',
    category: 'popular',
    extension: '.py',
    defaultFileName: 'main.py',
    highlightLang: 'python',
    versionDisplay: 'Python 3.11',
    badgeColor: '#3b82f6',
    starterCode: `# Coding with Shankking94 - Online Python Compiler

def greet(name: str) -> str:
    return f"Hello, {name}! Welcome to Coding with Shankking94."

if __name__ == "__main__":
    print(greet("Developer"))
    
    # List comprehension example
    squares = [x**2 for x in range(1, 6)]
    print(f"Squares from 1 to 5: {squares}")
`,
  },
  {
    id: 'c',
    name: 'C',
    category: 'popular',
    extension: '.c',
    defaultFileName: 'main.c',
    highlightLang: 'c',
    versionDisplay: 'GCC 11+',
    badgeColor: '#64748b',
    starterCode: `// Coding with Shankking94 - Online C Compiler
#include <stdio.h>

int main() {
    printf("Hello, World from C!\\n");
    
    int a = 10, b = 20;
    int sum = a + b;
    printf("Sum of %d and %d is %d\\n", a, b, sum);
    
    return 0;
}
`,
  },
  {
    id: 'cpp',
    name: 'C++',
    category: 'popular',
    extension: '.cpp',
    defaultFileName: 'main.cpp',
    highlightLang: 'cpp',
    versionDisplay: 'C++20 (GCC)',
    badgeColor: '#0284c7',
    starterCode: `// Coding with Shankking94 - Online C++ Compiler
#include <iostream>
#include <vector>
#include <numeric>

int main() {
    std::cout << "Hello, World from C++20!\\n";
    
    std::vector<int> numbers = {10, 20, 30, 40, 50};
    int total = std::accumulate(numbers.begin(), numbers.end(), 0);
    
    std::cout << "Vector sum = " << total << "\\n";
    return 0;
}
`,
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    category: 'popular',
    extension: '.js',
    defaultFileName: 'index.js',
    highlightLang: 'javascript',
    versionDisplay: 'Node.js LTS',
    badgeColor: '#eab308',
    starterCode: `// Coding with Shankking94 - Online JavaScript (Node.js) Compiler

console.log("Hello, World from JavaScript (Node.js)!");

const users = [
  { id: 1, name: "Alice", role: "Developer" },
  { id: 2, name: "Bob", role: "Designer" },
  { id: 3, name: "Charlie", role: "AI Engineer" }
];

console.log("Team members:");
users.forEach(u => console.log(\` - \${u.name} (\${u.role})\`));
`,
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    category: 'popular',
    extension: '.ts',
    defaultFileName: 'index.ts',
    highlightLang: 'typescript',
    versionDisplay: 'TypeScript 5.x',
    badgeColor: '#3178c6',
    starterCode: `// Coding with Shankking94 - Online TypeScript Compiler

interface CodingChallenge {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  solved: boolean;
}

const challenge: CodingChallenge = {
  id: "algo-001",
  title: "Binary Search in Descending Array",
  difficulty: "Medium",
  solved: true
};

console.log("Active Challenge:", challenge);
`,
  },
  {
    id: 'csharp',
    name: 'C#',
    category: 'popular',
    extension: '.cs',
    defaultFileName: 'Program.cs',
    highlightLang: 'csharp',
    versionDisplay: '.NET 8',
    badgeColor: '#7c3aed',
    starterCode: `// Coding with Shankking94 - Online C# (.NET) Compiler
using System;
using System.Linq;

namespace CodingWithShankking94
{
    class Program
    {
        static void Main(string[] args)
        {
            Console.WriteLine("Hello, World from C# .NET!");
            
            int[] nums = { 1, 2, 3, 4, 5 };
            int evenSum = nums.Where(n => n % 2 == 0).Sum();
            Console.WriteLine($"Sum of even numbers: {evenSum}");
        }
    }
}
`,
  },
  {
    id: 'php',
    name: 'PHP',
    category: 'popular',
    extension: '.php',
    defaultFileName: 'index.php',
    highlightLang: 'php',
    versionDisplay: 'PHP 8.2+',
    badgeColor: '#8b5cf6',
    starterCode: `<?php
// Coding with Shankking94 - Online PHP Compiler

echo "Hello, World from PHP!\\n";

$topics = ["Data Structures", "Algorithms", "Full-Stack Web", "AI Learning"];
foreach ($topics as $index => $topic) {
    echo ($index + 1) . ". " . $topic . "\\n";
}
`,
  },
  {
    id: 'go',
    name: 'Go',
    category: 'popular',
    extension: '.go',
    defaultFileName: 'main.go',
    highlightLang: 'go',
    versionDisplay: 'Go 1.21+',
    badgeColor: '#00add8',
    starterCode: `// Coding with Shankking94 - Online Go Compiler
package main

import (
	"fmt"
)

func main() {
	fmt.Println("Hello, World from Go!")

	messages := []string{"Concurreny", "Goroutines", "Fast Compilation"}
	for i, msg := range messages {
		fmt.Printf("[%d] %s\\n", i+1, msg)
	}
}
`,
  },
  {
    id: 'rust',
    name: 'Rust',
    category: 'popular',
    extension: '.rs',
    defaultFileName: 'main.rs',
    highlightLang: 'rust',
    versionDisplay: 'Rust 1.75+',
    badgeColor: '#ef4444',
    starterCode: `// Coding with Shankking94 - Online Rust Compiler
fn main() {
    println!("Hello, World from Rust!");

    let numbers = vec![1, 2, 3, 4, 5];
    let product: i32 = numbers.iter().product();
    println!("Product of 1..=5 = {}", product);
}
`,
  },
  {
    id: 'mysql',
    name: 'SQL (MySQL)',
    category: 'popular',
    extension: '.sql',
    defaultFileName: 'query.sql',
    highlightLang: 'sql',
    versionDisplay: 'MySQL 8.0',
    badgeColor: '#0284c7',
    starterCode: `-- Coding with Shankking94 - Online SQL Compiler

CREATE TABLE students (
    id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    track VARCHAR(50) NOT NULL,
    rating INT DEFAULT 1200
);

INSERT INTO students (name, track, rating) VALUES
('Shankking', 'Full Stack & AI', 1850),
('Aarav', 'DSA & Algorithms', 1600),
('Diya', 'Java Backend', 1720);

SELECT * FROM students ORDER BY rating DESC;
`,
  },
  {
    id: 'html',
    name: 'HTML / CSS / JS',
    category: 'popular',
    extension: '.html',
    defaultFileName: 'index.html',
    highlightLang: 'html',
    versionDisplay: 'Modern Web Sandbox',
    badgeColor: '#f97316',
    starterCode: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Coding with Shankking94</title>
  <style>
    body { font-family: sans-serif; text-align: center; padding: 40px; background: #0f172a; color: #f8fafc; }
    h1 { color: #f97316; }
    .card { background: #1e293b; border-radius: 12px; padding: 24px; max-width: 480px; margin: auto; }
    button { background: #f97316; color: white; border: none; padding: 10px 20px; border-radius: 8px; font-weight: bold; cursor: pointer; }
    button:hover { background: #ea580c; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Coding with Shankking94</h1>
    <p>Interactive web sandbox editor.</p>
    <button onclick="document.getElementById('msg').innerText = 'Online Compiler is running smoothly!'">Click Me</button>
    <p id="msg" style="margin-top: 16px; color: #38bdf8;"></p>
  </div>
</body>
</html>
`,
  },
];

/**
 * Extended list of supported OneCompiler languages for the searchable picker
 */
export const ADDITIONAL_LANGUAGES: CompilerLanguage[] = [
  {
    id: 'kotlin',
    name: 'Kotlin',
    category: 'general',
    extension: '.kt',
    defaultFileName: 'Main.kt',
    highlightLang: 'kotlin',
    starterCode: `fun main() {\n    println("Hello, World from Kotlin!")\n}`,
  },
  {
    id: 'swift',
    name: 'Swift',
    category: 'general',
    extension: '.swift',
    defaultFileName: 'main.swift',
    highlightLang: 'swift',
    starterCode: `import Foundation\nprint("Hello, World from Swift!")`,
  },
  {
    id: 'ruby',
    name: 'Ruby',
    category: 'general',
    extension: '.rb',
    defaultFileName: 'main.rb',
    highlightLang: 'ruby',
    starterCode: `puts "Hello, World from Ruby!"`,
  },
  {
    id: 'bash',
    name: 'Bash / Shell',
    category: 'systems',
    extension: '.sh',
    defaultFileName: 'script.sh',
    highlightLang: 'bash',
    starterCode: `#!/bin/bash\necho "Hello from Bash shell!"\nuname -a`,
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    category: 'database',
    extension: '.sql',
    defaultFileName: 'query.sql',
    highlightLang: 'sql',
    starterCode: `SELECT version();`,
  },
  {
    id: 'sqlite',
    name: 'SQLite',
    category: 'database',
    extension: '.sql',
    defaultFileName: 'query.sql',
    highlightLang: 'sql',
    starterCode: `SELECT sqlite_version();`,
  },
  {
    id: 'r',
    name: 'R',
    category: 'general',
    extension: '.r',
    defaultFileName: 'main.r',
    highlightLang: 'r',
    starterCode: `cat("Hello, World from R!\\n")`,
  },
  {
    id: 'scala',
    name: 'Scala',
    category: 'general',
    extension: '.scala',
    defaultFileName: 'Main.scala',
    highlightLang: 'scala',
    starterCode: `object Main extends App {\n  println("Hello from Scala!")\n}`,
  },
  {
    id: 'dart',
    name: 'Dart',
    category: 'general',
    extension: '.dart',
    defaultFileName: 'main.dart',
    highlightLang: 'dart',
    starterCode: `void main() {\n  print('Hello from Dart!');\n}`,
  },
];

export const ALL_COMPILER_LANGUAGES: CompilerLanguage[] = [
  ...FEATURED_LANGUAGES,
  ...ADDITIONAL_LANGUAGES,
];

/**
 * Normalizes user/article/class language aliases to official OneCompiler slugs.
 * E.g., 'java', 'Java', 'language-java' -> 'java'
 *       'py', 'python3', 'Python' -> 'python'
 *       'c++', 'cpp' -> 'cpp'
 *       'js', 'javascript', 'node' -> 'javascript'
 *       'ts', 'typescript' -> 'typescript'
 *       'c#', 'csharp', 'cs' -> 'csharp'
 *       'sql', 'mysql', 'postgres' -> 'mysql' / 'postgresql'
 */
export const normalizeLanguageId = (rawLang?: string | null): string => {
  if (!rawLang) return 'java';

  const cleaned = rawLang
    .toLowerCase()
    .trim()
    .replace(/^language-/, '')
    .replace(/^lang-/, '')
    .replace(/\+/g, 'p') // c++ -> cpp
    .replace(/#/g, 'sharp'); // c# -> csharp

  switch (cleaned) {
    case 'java':
    case 'jvm':
      return 'java';
    case 'python':
    case 'py':
    case 'python3':
    case 'py3':
      return 'python';
    case 'c':
      return 'c';
    case 'cpp':
    case 'cplusplus':
    case 'cc':
    case 'cxx':
      return 'cpp';
    case 'javascript':
    case 'js':
    case 'node':
    case 'nodejs':
      return 'javascript';
    case 'typescript':
    case 'ts':
      return 'typescript';
    case 'csharp':
    case 'cs':
    case 'dotnet':
      return 'csharp';
    case 'php':
    case 'php8':
      return 'php';
    case 'go':
    case 'golang':
      return 'go';
    case 'rust':
    case 'rs':
      return 'rust';
    case 'sql':
    case 'mysql':
    case 'mariadb':
      return 'mysql';
    case 'postgresql':
    case 'postgres':
    case 'pgsql':
      return 'postgresql';
    case 'sqlite':
    case 'sqlite3':
      return 'sqlite';
    case 'html':
    case 'htm':
    case 'css':
    case 'web':
      return 'html';
    case 'bash':
    case 'sh':
    case 'shell':
    case 'zsh':
      return 'bash';
    case 'kotlin':
    case 'kt':
      return 'kotlin';
    case 'swift':
      return 'swift';
    case 'ruby':
    case 'rb':
      return 'ruby';
    case 'dart':
      return 'dart';
    case 'scala':
      return 'scala';
    case 'r':
      return 'r';
    default: {
      const match = ALL_COMPILER_LANGUAGES.find(
        (l) => l.id === cleaned || l.name.toLowerCase() === cleaned
      );
      return match ? match.id : 'java';
    }
  }
};

/**
 * Returns the full language configuration object for an ID.
 */
export const getLanguageConfig = (langId?: string | null): CompilerLanguage => {
  const normalized = normalizeLanguageId(langId);
  const found = ALL_COMPILER_LANGUAGES.find((l) => l.id === normalized);
  return (
    found ||
    FEATURED_LANGUAGES[0] // fallback to Java
  );
};
