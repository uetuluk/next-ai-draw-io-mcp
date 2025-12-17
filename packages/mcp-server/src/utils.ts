/**
 * XML utilities for draw.io diagram manipulation
 * Validation and auto-fix functions for mxCell XML
 */

import { DOMParser } from "linkedom"

// Structural attributes that should not be duplicated
const STRUCTURAL_ATTRS = [
    "edge",
    "parent",
    "source",
    "target",
    "vertex",
    "connectable",
]

// Valid XML entity names
const VALID_ENTITIES = new Set(["lt", "gt", "amp", "quot", "apos"])

/**
 * Format XML string with proper indentation
 */
export function formatXML(xml: string, indent: string = "  "): string {
    let formatted = ""
    let pad = 0

    xml = xml.replace(/>\s*</g, "><").trim()
    const tags = xml.split(/(?=<)|(?<=>)/g).filter(Boolean)

    tags.forEach((node, index) => {
        if (node.match(/^<\/\w/)) {
            pad = Math.max(0, pad - 1)
            formatted += indent.repeat(pad) + node + "\n"
        } else if (node.match(/^<\w[^>]*[^/]>.*$/)) {
            formatted += indent.repeat(pad) + node
            const nextIndex = index + 1
            if (nextIndex < tags.length && tags[nextIndex].startsWith("<")) {
                formatted += "\n"
                if (!node.match(/^<\w[^>]*\/>$/)) {
                    pad++
                }
            }
        } else if (node.match(/^<\w[^>]*\/>$/)) {
            formatted += indent.repeat(pad) + node + "\n"
        } else if (node.startsWith("<")) {
            formatted += indent.repeat(pad) + node + "\n"
        } else {
            formatted += node
        }
    })

    return formatted.trim()
}

/**
 * Check for duplicate structural attributes in a tag
 */
function checkDuplicateAttributes(xml: string): string | null {
    const structuralSet = new Set(STRUCTURAL_ATTRS)
    const tagPattern = /<[^>]+>/g
    let tagMatch

    while ((tagMatch = tagPattern.exec(xml)) !== null) {
        const tag = tagMatch[0]
        const attrPattern = /\s([a-zA-Z_:][a-zA-Z0-9_:.-]*)\s*=/g
        const attributes = new Map<string, number>()
        let attrMatch

        while ((attrMatch = attrPattern.exec(tag)) !== null) {
            const attrName = attrMatch[1]
            attributes.set(attrName, (attributes.get(attrName) || 0) + 1)
        }

        const duplicates = Array.from(attributes.entries())
            .filter(([name, count]) => count > 1 && structuralSet.has(name))
            .map(([name]) => name)

        if (duplicates.length > 0) {
            return `Duplicate structural attribute(s): ${duplicates.join(", ")}`
        }
    }
    return null
}

/**
 * Check for duplicate IDs in XML
 */
function checkDuplicateIds(xml: string): string | null {
    const idPattern = /\bid\s*=\s*["']([^"']+)["']/gi
    const ids = new Map<string, number>()
    let idMatch

    while ((idMatch = idPattern.exec(xml)) !== null) {
        const id = idMatch[1]
        ids.set(id, (ids.get(id) || 0) + 1)
    }

    const duplicateIds = Array.from(ids.entries())
        .filter(([, count]) => count > 1)
        .map(([id, count]) => `'${id}' (${count}x)`)

    if (duplicateIds.length > 0) {
        return `Duplicate ID(s): ${duplicateIds.slice(0, 3).join(", ")}`
    }
    return null
}

/**
 * Check for invalid entity references
 */
function checkEntityReferences(xml: string): string | null {
    const xmlWithoutComments = xml.replace(/<!--[\s\S]*?-->/g, "")
    const bareAmpPattern = /&(?!(?:lt|gt|amp|quot|apos|#))/g

    if (bareAmpPattern.test(xmlWithoutComments)) {
        return "Unescaped & character(s). Replace & with &amp;"
    }

    const invalidEntityPattern = /&([a-zA-Z][a-zA-Z0-9]*);/g
    let entityMatch

    while ((entityMatch = invalidEntityPattern.exec(xmlWithoutComments)) !== null) {
        if (!VALID_ENTITIES.has(entityMatch[1])) {
            return `Invalid entity: &${entityMatch[1]};`
        }
    }
    return null
}

/**
 * Check for nested mxCell tags
 */
function checkNestedMxCells(xml: string): string | null {
    const cellTagPattern = /<\/?mxCell[^>]*>/g
    const cellStack: number[] = []
    let cellMatch

    while ((cellMatch = cellTagPattern.exec(xml)) !== null) {
        const tag = cellMatch[0]
        if (tag.startsWith("</mxCell>")) {
            if (cellStack.length > 0) cellStack.pop()
        } else if (!tag.endsWith("/>")) {
            cellStack.push(cellMatch.index)
            if (cellStack.length > 1) {
                return "Nested mxCell tags found. Cells should be siblings."
            }
        }
    }
    return null
}

/**
 * Validates draw.io XML structure for common issues
 * @param xml - The XML string to validate
 * @returns null if valid, error message if invalid
 */
export function validateMxCellStructure(xml: string): string | null {
    // DOM parsing check
    try {
        const parser = new DOMParser()
        const doc = parser.parseFromString(xml, "text/xml")
        const parseErrors = doc.getElementsByTagName("parsererror")
        if (parseErrors.length > 0) {
            return "XML syntax error - check for unescaped special characters"
        }
    } catch {
        // Fall through to regex checks
    }

    // Check for CDATA wrapper
    if (/^\s*<!\[CDATA\[/.test(xml)) {
        return "XML wrapped in CDATA section - remove <![CDATA[ wrapper"
    }

    // Check duplicate attributes
    const dupAttrError = checkDuplicateAttributes(xml)
    if (dupAttrError) return dupAttrError

    // Check duplicate IDs
    const dupIdError = checkDuplicateIds(xml)
    if (dupIdError) return dupIdError

    // Check entity references
    const entityError = checkEntityReferences(xml)
    if (entityError) return entityError

    // Check empty IDs
    if (/<mxCell[^>]*\sid\s*=\s*["']\s*["'][^>]*>/g.test(xml)) {
        return "Found mxCell with empty id attribute"
    }

    // Check nested mxCells
    const nestedError = checkNestedMxCells(xml)
    if (nestedError) return nestedError

    return null
}

/**
 * Attempts to auto-fix common XML issues
 * @param xml - The XML string to fix
 * @returns Object with fixed XML and list of fixes applied
 */
export function autoFixXml(xml: string): { fixed: string; fixes: string[] } {
    let fixed = xml
    const fixes: string[] = []

    // Fix JSON-escaped XML
    if (/=\\"/.test(fixed)) {
        fixed = fixed.replace(/\\"/g, '"').replace(/\\n/g, "\n")
        fixes.push("Fixed JSON-escaped XML")
    }

    // Remove CDATA wrapper
    if (/^\s*<!\[CDATA\[/.test(fixed)) {
        fixed = fixed.replace(/^\s*<!\[CDATA\[/, "").replace(/\]\]>\s*$/, "")
        fixes.push("Removed CDATA wrapper")
    }

    // Fix duplicate attributes
    let dupAttrFixed = false
    fixed = fixed.replace(/<[^>]+>/g, (tag) => {
        let newTag = tag
        for (const attr of STRUCTURAL_ATTRS) {
            const attrRegex = new RegExp(`\\s${attr}\\s*=\\s*["'][^"']*["']`, "gi")
            const matches = tag.match(attrRegex)
            if (matches && matches.length > 1) {
                let firstKept = false
                newTag = newTag.replace(attrRegex, (m) => {
                    if (!firstKept) {
                        firstKept = true
                        return m
                    }
                    dupAttrFixed = true
                    return ""
                })
            }
        }
        return newTag
    })
    if (dupAttrFixed) {
        fixes.push("Removed duplicate structural attributes")
    }

    // Fix unescaped & characters
    const ampersandPattern = /&(?!(?:lt|gt|amp|quot|apos|#[0-9]+|#x[0-9a-fA-F]+);)/g
    if (ampersandPattern.test(fixed)) {
        fixed = fixed.replace(ampersandPattern, "&amp;")
        fixes.push("Escaped unescaped & characters")
    }

    // Fix unescaped < in attribute values
    const hasUnescapedLt = /=\s*"[^"]*<[^"]*"/.test(fixed)
    if (hasUnescapedLt) {
        fixed = fixed.replace(/=\s*"([^"]*)"/g, (_match, value) => {
            const escaped = value.replace(/</g, "&lt;")
            return `="${escaped}"`
        })
        fixes.push("Escaped < characters in attribute values")
    }

    return { fixed, fixes }
}

/**
 * Validates XML and attempts to fix if invalid
 */
export function validateAndFixXml(xml: string): {
    valid: boolean
    error: string | null
    fixed: string | null
    fixes: string[]
} {
    let error = validateMxCellStructure(xml)

    if (!error) {
        return { valid: true, error: null, fixed: null, fixes: [] }
    }

    const { fixed, fixes } = autoFixXml(xml)
    error = validateMxCellStructure(fixed)

    if (!error) {
        return { valid: true, error: null, fixed, fixes }
    }

    return {
        valid: false,
        error,
        fixed: fixes.length > 0 ? fixed : null,
        fixes,
    }
}
