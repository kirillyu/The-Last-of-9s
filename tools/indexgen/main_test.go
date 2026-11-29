package main

import (
	"fmt"
	"strings"
	"testing"
)

// Before the fix the slider showed the first five blocks, so block 6 and
// later never appeared in "Latest posts".
func TestLatestPostsShowTheNewestBlocks(t *testing.T) {
	var articles []Article
	for block := 1; block <= 7; block++ {
		articles = append(articles, Article{
			Lang:  "en",
			Path:  fmt.Sprintf("block-%d.md", block),
			Front: FrontMatter{Title: fmt.Sprintf("Block %d", block), Block: block},
		})
	}

	out := strings.Join(renderLatest("en", articles), "\n")

	last := -1
	for _, block := range []int{7, 6, 5, 4, 3} {
		pos := strings.Index(out, fmt.Sprintf("block-%d.html", block))
		if pos < 0 {
			t.Fatalf("block %d is missing from Latest posts", block)
		}
		if pos < last {
			t.Fatalf("block %d is out of order, newest must come first", block)
		}
		last = pos
	}
	for _, block := range []int{1, 2} {
		if strings.Contains(out, fmt.Sprintf("block-%d.html", block)) {
			t.Errorf("block %d must not be in Latest posts, only the five newest", block)
		}
	}
}

func TestReadMinutesSkipPhoneSchemes(t *testing.T) {
	text := strings.Repeat("word ", 660)
	desk := "<div class=\"exc-scene exc-scene--desk\" data-scene=\"x-desk\"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>\n"
	phone := "<div class=\"exc-scene exc-scene--phone\" data-scene=\"x-phone\"><noscript>Схема. Для просмотра нужен JavaScript.</noscript></div>\n"
	base := estimateReadMinutes(text + "\n" + desk)
	if got := estimateReadMinutes(text + "\n" + desk + phone + phone + phone); got != base {
		t.Errorf("phone twins changed the reading time: %d, want %d", got, base)
	}
}
