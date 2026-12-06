package com.pcmarket.community.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Local, zero-cost profanity filter for Community posts and comments (shared by Web and Mobile).
 * Loads words/phrases from classpath:profanity-words.txt and replaces matched terms with "***".
 * Supports evasion resistance: repeated/stretched letters ("đmmmmmm", "vclllll", "lồoooon"),
 * separator insertion ("đ.m", "v.c.l", "f.u.c.k"), and glued strong roots ("địtmẹ", "đm123", "fuckyou").
 */
@Component
public class ProfanityFilter {

    private static final Logger log = LoggerFactory.getLogger(ProfanityFilter.class);
    private static final String DEFAULT_WORDLIST_PATH = "profanity-words.txt";
    private static final String MASK = "***";
    private static final int REGEX_FLAGS =
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS;

    private final Pattern normalizedPattern;
    private final Pattern substringPattern;
    private final Pattern exactPattern;

    private enum Section {
        EXACT,
        NORMALIZED,
        SUBSTRING
    }

    public ProfanityFilter() {
        List<String> exactTerms = new ArrayList<>();
        List<String> normalizedTerms = new ArrayList<>();
        List<String> substringTerms = new ArrayList<>();
        loadWordlist(DEFAULT_WORDLIST_PATH, exactTerms, normalizedTerms, substringTerms);
        this.normalizedPattern = compileNormalizedPattern(normalizedTerms);
        this.substringPattern = compileSubstringPattern(substringTerms);
        this.exactPattern = compileExactPattern(exactTerms);
        log.info("Loaded profanity filter: {} substring roots, {} exact terms, {} normalized phrases",
                substringTerms.size(), exactTerms.size(), normalizedTerms.size());
    }

    /**
     * Replaces profanity/vulgar terms in the given text with "***" while keeping safe text intact.
     */
    public String censor(String text) {
        if (text == null || text.isBlank()) {
            return text;
        }

        // Normalize to NFC so iOS/macOS NFD Vietnamese text matches NFC wordlist entries reliably.
        String result = Normalizer.normalize(text, Normalizer.Form.NFC);

        // 1) Diacritic-insensitive multi-word phrases first (e.g. "vãi lonnn", "vãilồn", "đit mẹẹẹ").
        if (normalizedPattern != null) {
            result = censorNormalized(result);
        }

        // 2) Strong unambiguous roots anywhere in a token (e.g. "đmmmmmm", "đm123", "địtmẹ", "nguvcl", "fuckyou").
        if (substringPattern != null) {
            result = substringPattern.matcher(result).replaceAll(MASK);
        }

        // 3) Word-bounded exact terms with repeated-char & separator tolerance (e.g. "dmmmmmm", "vllll", "lồnnn").
        if (exactPattern != null) {
            result = exactPattern.matcher(result).replaceAll(MASK);
        }

        return result;
    }

    private String censorNormalized(String nfcText) {
        int len = nfcText.length();
        StringBuilder folded = new StringBuilder(len);
        int[] origStart = new int[len];
        int[] origEnd = new int[len];
        int foldedLen = 0;

        for (int i = 0; i < len; i++) {
            char c = nfcText.charAt(i);
            if (Character.getType(c) == Character.NON_SPACING_MARK) {
                if (foldedLen > 0) {
                    origEnd[foldedLen - 1] = i + 1;
                }
                continue;
            }
            char foldedChar = foldChar(c);
            folded.append(foldedChar);
            origStart[foldedLen] = i;
            origEnd[foldedLen] = i + 1;
            foldedLen++;
        }

        Matcher matcher = normalizedPattern.matcher(folded);
        if (!matcher.find()) {
            return nfcText;
        }

        StringBuilder out = new StringBuilder(len);
        int lastOrigIndex = 0;
        do {
            int matchOrigStart = origStart[matcher.start()];
            int matchOrigEnd = origEnd[matcher.end() - 1];
            if (matchOrigStart >= lastOrigIndex) {
                out.append(nfcText, lastOrigIndex, matchOrigStart);
                out.append(MASK);
                lastOrigIndex = matchOrigEnd;
            }
        } while (matcher.find());

        out.append(nfcText, lastOrigIndex, len);
        return out.toString();
    }

    private void loadWordlist(
            String resourcePath,
            List<String> exactOut,
            List<String> normalizedOut,
            List<String> substringOut
    ) {
        ClassPathResource resource = new ClassPathResource(resourcePath);
        if (!resource.exists()) {
            log.warn("Profanity wordlist not found at classpath:{}", resourcePath);
            return;
        }

        Set<String> exactSet = new LinkedHashSet<>();
        Set<String> normalizedSet = new LinkedHashSet<>();
        Set<String> substringSet = new LinkedHashSet<>();
        Section section = Section.EXACT;

        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(resource.getInputStream(), StandardCharsets.UTF_8))) {
            String rawLine;
            while ((rawLine = reader.readLine()) != null) {
                String line = rawLine.trim();
                if (line.isEmpty() || line.startsWith("#")) {
                    continue;
                }
                if ("[EXACT]".equalsIgnoreCase(line)) {
                    section = Section.EXACT;
                    continue;
                }
                if ("[NORMALIZED]".equalsIgnoreCase(line)) {
                    section = Section.NORMALIZED;
                    continue;
                }
                if ("[SUBSTRING]".equalsIgnoreCase(line)) {
                    section = Section.SUBSTRING;
                    continue;
                }

                String nfc = normalizeNfc(line);
                if (nfc.isEmpty()) {
                    continue;
                }
                switch (section) {
                    case SUBSTRING -> substringSet.add(nfc);
                    case NORMALIZED -> {
                        String folded = foldDiacritics(nfc);
                        if (!folded.isEmpty()) {
                            normalizedSet.add(folded);
                        }
                    }
                    case EXACT -> exactSet.add(nfc);
                }
            }
        } catch (IOException e) {
            log.error("Failed to read profanity wordlist from classpath:{}", resourcePath, e);
        }

        exactOut.addAll(exactSet);
        normalizedOut.addAll(normalizedSet);
        substringOut.addAll(substringSet);
    }

    private static Pattern compileExactPattern(List<String> terms) {
        String alternation = buildAlternation(terms, false);
        if (alternation == null) {
            return null;
        }
        String regex = "(?<![\\p{L}\\p{N}_])(?:" + alternation + ")(?![\\p{L}\\p{N}_])";
        return Pattern.compile(regex, REGEX_FLAGS);
    }

    private static Pattern compileNormalizedPattern(List<String> terms) {
        String alternation = buildAlternation(terms, true);
        if (alternation == null) {
            return null;
        }
        String regex = "(?<![\\p{L}\\p{N}_])(?:" + alternation + ")(?![\\p{L}\\p{N}_])";
        return Pattern.compile(regex, REGEX_FLAGS);
    }

    private static Pattern compileSubstringPattern(List<String> terms) {
        String alternation = buildAlternation(terms, false);
        if (alternation == null) {
            return null;
        }
        // Mask the whole attached word/token whenever it contains a strong profanity root.
        String regex = "[\\p{L}\\p{N}_]*(?:" + alternation + ")[\\p{L}\\p{N}_]*";
        return Pattern.compile(regex, REGEX_FLAGS);
    }

    private static String buildAlternation(List<String> terms, boolean allowGluedPhraseWords) {
        if (terms == null || terms.isEmpty()) {
            return null;
        }
        List<String> sorted = new ArrayList<>(terms);
        sorted.sort(Comparator.comparingInt(String::length).reversed());

        StringBuilder alternation = new StringBuilder();
        for (String term : sorted) {
            String[] words = term.trim().split("\\s+");
            if (words.length == 0 || words[0].isEmpty()) {
                continue;
            }
            if (alternation.length() > 0) {
                alternation.append('|');
            }
            for (int i = 0; i < words.length; i++) {
                if (i > 0) {
                    alternation.append(allowGluedPhraseWords ? "[\\s.\\-_*]*" : "[\\s.\\-_]+");
                }
                alternation.append(buildFlexibleWordRegex(words[i]));
            }
        }
        return alternation.length() > 0 ? alternation.toString() : null;
    }

    /**
     * Converts a single word into a linear-time regex that catches:
     * - Repeated/stretched characters: "đm" -> "đmmmmmm", "vcl" -> "vclllll", "cc" -> "cccccc"
     * - Accent-to-base vowel stretching: "lồn" -> "lồoooon", "đéo" -> "đéoooo"
     * - Separator insertion: "đ.m", "v.c.l", "f.u.c.k" (excludes '-' for 2-char words so "C-C" stays intact)
     */
    private static String buildFlexibleWordRegex(String word) {
        int len = word.length();
        // Exclude hyphen '-' on 2-char words so hardware terms like "cáp C-C" are never matched.
        String sep = len >= 3 ? "[.\\-_*]?" : "[._*]?";

        StringBuilder regex = new StringBuilder();
        int i = 0;
        while (i < len) {
            char ch = word.charAt(i);
            int runCount = 1;
            while (i + runCount < len && Character.toLowerCase(word.charAt(i + runCount)) == Character.toLowerCase(ch)) {
                runCount++;
            }

            if (i > 0) {
                regex.append(sep);
            }

            String escaped = escapeRegexChar(ch);
            if (runCount == 1) {
                regex.append(escaped).append('+');
                String vowelTail = accentedVowelStretchClass(ch);
                if (vowelTail != null) {
                    regex.append(vowelTail);
                }
            } else {
                // Linear-time repeated char match requiring at least runCount occurrences (e.g. "cc" -> "cc", "c.c", "ccccc").
                regex.append(escaped)
                        .append("(?:").append(sep).append(escaped).append(')');
                if (runCount == 2) {
                    regex.append('+');
                } else {
                    regex.append('{').append(runCount - 1).append(",}");
                }
            }

            i += runCount;
        }
        return regex.toString();
    }

    /**
     * Allows stretching an accented Vietnamese vowel with its unaccented base vowel
     * (e.g. "lồoooon", "đéoooo", "cặaaac", "địiiiiit").
     */
    private static String accentedVowelStretchClass(char ch) {
        char lower = Character.toLowerCase(ch);
        if (lower <= 127 || lower == 'đ') {
            return null;
        }
        char base = foldChar(lower);
        return switch (base) {
            case 'a' -> "[aăâ" + lower + "]*";
            case 'e' -> "[eê" + lower + "]*";
            case 'i' -> "[i" + lower + "]*";
            case 'o' -> "[oôơ" + lower + "]*";
            case 'u' -> "[uư" + lower + "]*";
            case 'y' -> "[y" + lower + "]*";
            default -> null;
        };
    }

    private static String escapeRegexChar(char ch) {
        if ("\\^$.|?*+()[]{}".indexOf(ch) >= 0) {
            return "\\" + ch;
        }
        return String.valueOf(ch);
    }

    private static String normalizeNfc(String s) {
        if (s == null) {
            return "";
        }
        return Normalizer.normalize(s.trim(), Normalizer.Form.NFC);
    }

    private static String foldDiacritics(String s) {
        StringBuilder sb = new StringBuilder(s.length());
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            if (Character.getType(c) == Character.NON_SPACING_MARK) {
                continue;
            }
            sb.append(foldChar(c));
        }
        return sb.toString();
    }

    private static char foldChar(char c) {
        if (c == 'đ' || c == 'Đ') {
            return 'd';
        }
        String decomposed = Normalizer.normalize(String.valueOf(c), Normalizer.Form.NFD);
        for (int i = 0; i < decomposed.length(); i++) {
            char ch = decomposed.charAt(i);
            if (Character.getType(ch) != Character.NON_SPACING_MARK) {
                return Character.toLowerCase(ch);
            }
        }
        return String.valueOf(c).toLowerCase(Locale.ROOT).charAt(0);
    }
}
