const KEYWORD_MAP = {
    Career: ["career", "job", "नोकरी", "business", "promotion", "salary", "काम", "work", "profession", "office", "interview"],
    Marriage: ["marriage", "लग्न", "wife", "husband", "love", "relationship", "partner", "विवाह", "spouse", "wedding"],
    Finance: ["money", "पैसे", "finance", "wealth", "investment", "loan", "debt", "income", "धन", "profit", "loss"],
    Health: ["health", "आरोग्य", "illness", "disease", "hospital", "medicine", "fitness", "आजार", "pain", "surgery"],
    Children: ["children", "मुलं", "baby", "pregnant", "संतान", "son", "daughter", "child", "pregnancy"],
    Education: ["education", "शिक्षण", "exam", "study", "college", "university", "degree", "परीक्षा", "result", "marks"],
    Property: ["property", "घर", "house", "land", "flat", "rent", "buy", "sell", "जमीन", "plot", "real estate"],
    Dasha: ["dasha", "mahadasha", "antardasha", "दशा", "महादशा", "saturn period", "planetary period", "dasha end"]
};

const CATEGORY_CHARTS = {
    Career: ["D1", "D10"],
    Marriage: ["D1", "D9"],
    Finance: ["D1", "D2"],
    Health: ["D1", "D27"],
    Children: ["D1", "D7"],
    Education: ["D1", "D24"],
    Property: ["D1", "D4"],
    Dasha: ["D1"],
    General: ["D1"]
};

const CATEGORY_LEVEL = {
    Career: 2,
    Marriage: 2,
    Finance: 2,
    Health: 2,
    Children: 2,
    Education: 2,
    Property: 2,
    Dasha: 3,
    General: 1
};

const extractKeywords = (message) => {
    if (!message) return { category: "General", level: 1, charts: ["D1"] };

    const lowerMessage = message.toLowerCase();

    for (const [category, keywords] of Object.entries(KEYWORD_MAP)) {
        for (const keyword of keywords) {
            if (lowerMessage.includes(keyword.toLowerCase())) {
                return {
                    category,
                    level: CATEGORY_LEVEL[category],
                    charts: CATEGORY_CHARTS[category]
                };
            }
        }
    }

    return {
        category: "General",
        level: CATEGORY_LEVEL["General"],
        charts: CATEGORY_CHARTS["General"]
    };
};

module.exports = { extractKeywords };
