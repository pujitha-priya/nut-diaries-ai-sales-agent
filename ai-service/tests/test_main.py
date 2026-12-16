import unittest
from app.main import Product, LeadContext, detect_intent, retrieve_products, score_lead


class IntentTests(unittest.TestCase):
    def test_opt_out_has_priority(self):
        self.assertEqual(detect_intent("Please stop messaging me"), "opt_out")

    def test_discount_objection(self):
        self.assertEqual(detect_intent("Can I get a discount?"), "discount_objection")

    def test_unknown_message_is_general(self):
        self.assertEqual(detect_intent("Hello there"), "general")


class RetrievalTests(unittest.TestCase):
    def test_retrieves_relevant_product_and_ignores_out_of_stock(self):
        products = [
            Product(id="chia", name="Premium Chia Seeds", category="Seeds", stock=5),
            Product(id="almond", name="California Almonds", category="Dry Fruits", stock=5),
            Product(id="flax", name="Flax Seeds", category="Seeds", stock=0),
        ]
        result = retrieve_products("chia seeds for breakfast", products)
        self.assertEqual(result[0]["id"], "chia")
        self.assertNotIn("flax", [item["id"] for item in result])


class LeadScoreTests(unittest.TestCase):
    def test_score_and_band_are_deterministic(self):
        result = score_lead(LeadContext(email="a@example.com", goal="snacking", consent=True))
        self.assertEqual(result["score"], 65)
        self.assertEqual(result["qualification"], "warm")
        self.assertEqual(result["method"], "transparent_heuristic")


if __name__ == "__main__":
    unittest.main()
