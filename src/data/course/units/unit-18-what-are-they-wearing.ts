import { Shirt } from "lucide-react";
import type { CourseUnit } from "../../../types/course";
import { BG_UNITS } from "@/src/constants/images";

export const unit18WhatAreTheyWearing = {
  id: "unit-18",
  unitNumber: 18,
  title: "What are they wearing?",
  subtitle: "",
  status: "current",
  icon: Shirt,
  youtubeVideoId: "FIo1_1-xg60",
  backgroundUrl: BG_UNITS["bg-unit-2"],
  iconBgClass: "bg-lime-100",
  iconColorClass: "text-lime-700",
  words: [
    {
      id: "cap",
      word: "cap",
      audio:
        "https://github.com/luubinhan/KidStory/raw/refs/heads/main/public/sounds/cap.mp3",
      image:
        "https://colorfulstandard.com/cdn/shop/files/CS6010_Male_OrganicCottonCap-MarineBlue_2.jpg",
      translation: "mũ lưỡi trai",
    },
    {
      id: "jeans",
      image:
        "https://media.routine.vn/1200x1500/prod/media/10f24dpa030-m-indigo-quan-jean-nam-1-jpg-0u9s.webp",
      audio:
        "https://github.com/luubinhan/KidStory/raw/refs/heads/main/public/sounds/jeans.mp3",
      word: "jeans",
      translation: "quần jeans",
    },
    {
      id: "sneakers",
      word: "sneakers",
      image:
        "https://www.chapi.vn/img/product/2024/11/13/giay-the-thao-sieu-nhe-runf-20-500x500.jpg",
      audio:
        "https://github.com/luubinhan/KidStory/raw/refs/heads/main/public/sounds/sneakers.mp3",
      translation: "giày thể thao",
    },
    {
      id: "sunglasses",
      word: "sunglasses",
      image:
        "https://kinhmateyeplus.com/wp-content/uploads/2025/06/IMG_1810.jpg",
      audio:
        "https://github.com/luubinhan/KidStory/raw/refs/heads/main/public/sounds/sunglasses.mp3",
      translation: "kính râm",
    },
    {
      id: "coat",
      word: "coat",
      image:
        "https://aokhoacnam.vn/upload/product/akn-182/ao-khoac-gio-nam-ghi-chinh-hang.jpg",
      audio:
        "https://github.com/luubinhan/KidStory/raw/refs/heads/main/public/sounds/coat.mp3",
      translation: "áo khoác",
    },
    {
      id: "shirt",
      word: "shirt",
      image:
        "https://lados.vn/wp-content/uploads/2024/11/1-socden-ld8161-2048x2048.webp",
      audio:
        "https://github.com/luubinhan/KidStory/raw/refs/heads/main/public/sounds/shirt.mp3",
      translation: "áo sơ mi",
    },
    {
      id: "flip-flops",
      word: "flip-flops",
      image:
        "https://down-vn.img.susercontent.com/file/vn-11134207-7r98o-ltthqzgw1bm2b1.webp",
      audio:
        "https://github.com/luubinhan/KidStory/raw/refs/heads/main/public/sounds/flip-flops.mp3",
      translation: "dép xỏ ngón",
    },
  ],
  practiceSentences: [
    { id: "unit-18-s-1", text: "he is wearing jeans" },
    { id: "unit-18-s-2", text: "she is wearing a coat" },
    { id: "unit-18-s-3", text: "they are wearing sneakers" },
  ],
  multipleChoiceQuestions: [
    {
      id: "unit-18-mc-1",
      textBefore: "He is wearing ",
      textAfter: ".",
      options: ["jeans", "sunglasses", "a cap", "a coat"],
      correctIndex: 0,
    },
    {
      id: "unit-18-mc-2",
      textBefore: "She is wearing ",
      textAfter: ".",
      options: ["a shirt", "flip-flops", "a coat", "jeans"],
      correctIndex: 2,
    },
    {
      id: "unit-18-mc-3",
      textBefore: "They are wearing ",
      textAfter: ".",
      options: ["sunglasses", "a cap", "sneakers", "a shirt"],
      correctIndex: 2,
    },
    {
      id: "unit-18-mc-4",
      textBefore: "You wear a cap on your ",
      textAfter: ".",
      options: ["feet", "head", "hands", "legs"],
      correctIndex: 1,
    },
    {
      id: "unit-18-mc-5",
      textBefore: "You wear sunglasses over your ",
      textAfter: ".",
      options: ["eyes", "ears", "knees", "hands"],
      correctIndex: 0,
    },
    {
      id: "unit-18-mc-6",
      textBefore: "He is wearing a shirt under his ",
      textAfter: ".",
      options: ["sneakers", "flip-flops", "coat", "cap"],
      correctIndex: 2,
    },
  ],
  typedAnswerQuestions: [],
} satisfies CourseUnit;
