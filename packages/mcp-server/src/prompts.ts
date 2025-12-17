/**
 * MCP Prompts for draw.io diagrams
 * Provides workflow guidance and diagram creation prompts
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { z } from "zod"

/**
 * Register diagram prompts
 */
export function registerPrompts(server: McpServer): void {
    // Diagram creation prompt with description
    server.prompt(
        "create-diagram",
        "Create a new draw.io diagram from a description",
        {
            description: z
                .string()
                .optional()
                .describe("Description of the diagram to create"),
        },
        ({ description }) => ({
            messages: [
                {
                    role: "user",
                    content: {
                        type: "text",
                        text: `Create a draw.io diagram based on the following description:

${description || "A simple flowchart"}

Instructions:
1. First call start_session to open the browser preview
2. Generate valid mxGraphModel XML with appropriate shapes and connections
3. Use display_diagram to show the complete diagram
4. All cells must have unique IDs
5. Use appropriate colors and styles for different element types`,
                    },
                },
            ],
        }),
    )

    // Flowchart creation prompt
    server.prompt(
        "create-flowchart",
        "Create a flowchart from process steps",
        {
            steps: z
                .string()
                .optional()
                .describe("Process steps for the flowchart"),
        },
        ({ steps }) => ({
            messages: [
                {
                    role: "user",
                    content: {
                        type: "text",
                        text: `Create a flowchart diagram with these process steps:

${steps || "Start -> Process -> Decision -> End"}

Guidelines:
- Use ellipse shapes for Start/End (green fill: #d5e8d4, red fill: #f8cecc)
- Use rectangles for process steps (blue fill: #dae8fc)
- Use diamonds for decisions (yellow fill: #fff2cc)
- Connect shapes with orthogonal edges
- Add appropriate labels to all elements`,
                    },
                },
            ],
        }),
    )

    // Sequence diagram prompt
    server.prompt(
        "create-sequence",
        "Create a UML sequence diagram",
        {
            actors: z.string().optional().describe("Actors in the sequence"),
            interactions: z
                .string()
                .optional()
                .describe("Interactions between actors"),
        },
        ({ actors, interactions }) => ({
            messages: [
                {
                    role: "user",
                    content: {
                        type: "text",
                        text: `Create a UML sequence diagram:

Actors: ${actors || "User, System, Database"}
Interactions: ${interactions || "User sends request, System processes, Database returns data"}

Guidelines:
- Use umlLifeline shapes for actors
- Solid arrows for synchronous messages
- Dashed arrows for responses
- Add labels to all messages
- Maintain proper vertical ordering`,
                    },
                },
            ],
        }),
    )

    // ER diagram prompt
    server.prompt(
        "create-er-diagram",
        "Create an entity-relationship diagram",
        {
            entities: z.string().optional().describe("Entities in the diagram"),
            relationships: z
                .string()
                .optional()
                .describe("Relationships between entities"),
        },
        ({ entities, relationships }) => ({
            messages: [
                {
                    role: "user",
                    content: {
                        type: "text",
                        text: `Create an ER diagram:

Entities: ${entities || "User, Order, Product"}
Relationships: ${relationships || "User has many Orders, Order contains Products"}

Guidelines:
- Use swimlane style for entity tables
- List primary keys (PK) and foreign keys (FK)
- Use crow's foot notation for relationships (ERone, ERmany)
- Color code different entity types`,
                    },
                },
            ],
        }),
    )

    // Class diagram prompt
    server.prompt(
        "create-class-diagram",
        "Create a UML class diagram",
        {
            classes: z
                .string()
                .optional()
                .describe("Classes and their relationships"),
        },
        ({ classes }) => ({
            messages: [
                {
                    role: "user",
                    content: {
                        type: "text",
                        text: `Create a UML class diagram:

Classes: ${classes || "Animal (abstract), Dog extends Animal, Cat extends Animal"}

Guidelines:
- Use swimlane style with stackLayout for classes
- Include attributes and methods sections
- Use +/- for public/private visibility
- Use hollow arrows for inheritance (endFill=0)
- Use filled diamonds for composition`,
                    },
                },
            ],
        }),
    )

    // Architecture diagram prompt
    server.prompt(
        "create-architecture",
        "Create a system architecture diagram",
        {
            components: z
                .string()
                .optional()
                .describe("System components to include"),
            provider: z
                .string()
                .optional()
                .describe("Cloud provider (AWS, GCP, Azure)"),
        },
        ({ components, provider }) => ({
            messages: [
                {
                    role: "user",
                    content: {
                        type: "text",
                        text: `Create a system architecture diagram:

Components: ${components || "Web Server, API Gateway, Database, Cache"}
Provider: ${provider || "AWS"}

Guidelines:
- Group related components in containers (VPC, subnets)
- Use appropriate icons or shapes for each component type
- Show data flow with labeled arrows
- Color code by component type or security level
- Include labels for all connections`,
                    },
                },
            ],
        }),
    )

    // Mind map prompt
    server.prompt(
        "create-mindmap",
        "Create a mind map diagram",
        {
            central: z.string().optional().describe("Central idea or topic"),
            topics: z.string().optional().describe("Main topics to include"),
        },
        ({ central, topics }) => ({
            messages: [
                {
                    role: "user",
                    content: {
                        type: "text",
                        text: `Create a mind map:

Central Idea: ${central || "Project Planning"}
Topics: ${topics || "Timeline, Resources, Goals, Risks"}

Guidelines:
- Place central idea in the middle (larger, bold)
- Arrange main topics radially around center
- Use curved edges for organic feel
- Color code different branches
- Add sub-topics as needed`,
                    },
                },
            ],
        }),
    )
}
