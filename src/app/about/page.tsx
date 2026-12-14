"use client";

import { useLanguage } from "@/context/LanguageContext";
import { motion } from "framer-motion";
import Image from "next/image";
import { useState } from "react";

interface Experience {
  id: string;
  company: string;
  position: string;
  duration: string;
  location: string;
  description: string;
  achievements: string[];
  technologies: string[];
}

const experiences: Experience[] = [
  {
    id: "ecobank-risk",
    company: "Ecobank Transnational Incorporated",
    position: "Développeur Web & SQL",
    duration: "Novembre 2024 - Présent",
    location: "Lomé, Togo",
    description:
      "Automatisation des processus d'évaluation des risques des portefeuilles de prêts et développement de solutions d'analyse financière.",
    achievements: [
      "Automatisation des processus d'évaluation des risques des portefeuilles de prêts (VBA & .NET)",
      "Développement de fonctions SQL pour l'analyse et le calcul des indicateurs de risque",
      "Support à l'analyse de portefeuille de crédits et aide à la prise de décision stratégique",
      "Utilisation de SQL et Excel pour le traitement et l'analyse de données",
      "Amélioration de l'efficacité des processus d'évaluation des risques",
    ],
    technologies: ["VBA", ".NET", "SQL Server", "Excel", "C#", "Risk Analysis"],
  },
  {
    id: "ecobank-togo",
    company: "Ecobank Togo",
    position: "Développeur Web",
    duration: "Mai 2024 - Novembre 2024",
    location: "Lomé, Togo",
    description: "Développement d'un système d'automatisation des prêts au personnel avec une approche Full Stack moderne.",
    achievements: [
      "Projet d'automatisation des prêts au personnel pour améliorer l'efficacité RH",
      "Développement Front-End et Back-End avec ASP.Net Core MVC et jQuery",
      "Collaboration étroite avec les équipes RH et IT pour répondre aux besoins métier",
      "Détection et résolution proactive de bugs techniques",
      "Rédaction de documentation complète et de guides utilisateurs détaillés",
    ],
    technologies: ["ASP.Net Core MVC", "jQuery", "C#", "SQL Server", "HTML5", "CSS3"],
  },
  {
    id: "artifice",
    company: "Artifice Corporation",
    position: "Développeur Web",
    duration: "Mai 2023 - Février 2024",
    location: "Lomé, Togo",
    description:
      "Conception et développement d'applications web innovantes en respectant les spécifications techniques du cahier des charges.",
    achievements: [
      "Conception et programmation d'applications logicielles respectant le cahier des charges",
      "Développement d'une application web de présentation d'exposition avec Laravel & Vue.js",
      "Développement d'une application web de gestion d'incubateur de startups avec Laravel",
      "Respect des délais de livraison et des standards de qualité",
      "Collaboration avec les équipes design et produit",
    ],
    technologies: ["Laravel", "Vue.js", "PHP", "MySQL", "JavaScript", "Bootstrap"],
  },
  {
    id: "nitch-corp",
    company: "NITCH-CORP",
    position: "Développeur Full Stack",
    duration: "Juillet 2022 - Mars 2024",
    location: "Lomé, Togo",
    description: "Développement d'applications web et mobiles avec gestion de projets et respect des délais de livraison.",
    achievements: [
      "Développement Front-End avec Angular pour une application de gestion du personnel",
      "Développement d'une application mobile de réservation de véhicules avec Flutter & Firebase",
      "Gestion et pilotage de projets en respectant les délais de livraison",
      "Optimisation des performances et de l'expérience utilisateur",
      "Formation et support technique aux utilisateurs finaux",
    ],
    technologies: ["Angular", "Flutter", "Firebase", "TypeScript", "Dart", "Node.js"],
  },
  {
    id: "xotufe",
    company: "XOTUFE-Group",
    position: "Développeur Mobile (CDD)",
    duration: "Juillet 2022 - Octobre 2022",
    location: "Lomé, Togo",
    description: "Développement spécialisé d'une application mobile de réservation avec une équipe collaborative.",
    achievements: [
      "Développement d'une application mobile de réservation de véhicules (Flutter & Firebase)",
      "Collaboration avec une équipe pour concevoir une interface intuitive et performante",
      "Intégration des fonctionnalités clés (réservations, gestion des utilisateurs, etc.)",
      "Optimisation des performances mobiles et de la réactivité",
      "Tests et validation des fonctionnalités développées",
    ],
    technologies: ["Flutter", "Firebase", "Dart", "Firebase Auth", "Firestore"],
  },
  {
    id: "ky-digitals",
    company: "KY Digitals",
    position: "Lead Developer / Développeur Web Indépendant",
    duration: "Juin 2021 - Présent",
    location: "Lomé, Togo",
    description: "Direction technique et développement d'applications web modernes avec optimisation SEO et performances avancées.",
    achievements: [
      "Développement et maintenance d'applications web avec React, Next.js et Express",
      "Optimisation SEO et performances avec les fonctionnalités avancées de Next.js (SSR, SSG)",
      "Construction et intégration d'API REST robustes et sécurisées",
      "Gestion de bases de données pour fournir des solutions évolutives",
      "Direction technique et encadrement d'équipes de développement",
    ],
    technologies: ["React", "Next.js", "Express", "Node.js", "MongoDB", "TypeScript", "Prisma"],
  },
];

export default function AboutPage() {
  const { t } = useLanguage();
  const [activeExperience, setActiveExperience] = useState(experiences[0].id);

  const currentExperience = experiences.find((exp) => exp.id === activeExperience) || experiences[0];

  return (
    <main className="min-h-screen py-20">
      <div className="container px-4 mx-auto sm:px-6 lg:px-8">
        {/* Header */}
        <motion.div
          className="mb-16 text-center"
          initial={{ opacity: 0, y: -50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <h1 className="mb-4 text-4xl font-bold text-transparent bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text">
            {t.about.title}
          </h1>
          <div className="w-24 h-1 mx-auto bg-blue-500 rounded-full"></div>
        </motion.div>

        {/* About Section */}
        <motion.section className="mb-20" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 0.5 }}>
          <div className="grid items-center grid-cols-1 gap-12 lg:grid-cols-2">
            {/* Text Content */}
            <motion.div initial={{ x: -50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ delay: 0.3, duration: 0.5 }}>
              <h2 className="mb-6 text-3xl font-bold text-gray-800 dark:text-white">
                {t.about.subtitle} <span className="text-blue-500">{t.about.role}</span>
              </h2>
              <p className="mb-6 leading-relaxed text-gray-600 dark:text-gray-300">{t.about.bio1}</p>
              <p className="mb-8 leading-relaxed text-gray-600 dark:text-gray-300">{t.about.bio2}</p>
              {/* Professional Stats */}
              <div className="grid grid-cols-2 gap-6 p-6 mb-8 bg-white shadow-lg dark:bg-gray-800 rounded-xl">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-500">4+</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">{t.about.yearsExperience}</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-500">40+</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">{t.about.projectsCompleted}</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-500">15+</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">{t.about.technologiesMastered}</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-500">6</div>
                  <div className="text-sm text-gray-600 dark:text-gray-300">Entreprises</div>
                </div>
              </div>
              {/* Contact Info */}
              <div className="grid grid-cols-2 gap-4 mb-8">
                <div>
                  <h4 className="mb-2 font-bold text-gray-700 dark:text-gray-200">{t.about.name}</h4>
                  <p className="text-gray-600 dark:text-gray-300">TCHANGAI Florentin Kybaloo</p>
                </div>
                <div>
                  <h4 className="mb-2 font-bold text-gray-700 dark:text-gray-200">{t.about.email}</h4>
                  <p className="text-gray-600 dark:text-gray-300">kybalooflo@gmail.com</p>
                </div>
                <div>
                  <h4 className="mb-2 font-bold text-gray-700 dark:text-gray-200">{t.about.location}</h4>
                  <p className="text-gray-600 dark:text-gray-300">Lomé, Togo</p>
                </div>
                <div>
                  <h4 className="mb-2 font-bold text-gray-700 dark:text-gray-200">{t.about.availability}</h4>
                  <p className="text-green-500">{t.about.availabilityStatus}</p>
                </div>
              </div>{" "}
              {/* Action Buttons */}
              <div className="flex flex-wrap gap-4">
                <a
                  href="https://linkedin.com/in/kybaloo"
                  className="inline-flex items-center px-6 py-3 font-medium text-blue-600 transition-colors border border-blue-600 rounded-lg dark:text-blue-400 dark:border-blue-400 hover:bg-blue-600/10"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t.about.linkedinProfile}
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 ml-2" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.761 0 5-2.239 5-5v-14c0-2.761-2.239-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                  </svg>
                </a>
              </div>
            </motion.div>

            {/* Profile Image */}
            <motion.div
              className="flex justify-center"
              initial={{ x: 50, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.5 }}
            >
              <div className="relative w-80 h-80">
                <div className="absolute rounded-xl -inset-4 bg-gradient-to-r from-blue-500/20 to-purple-500/20 rotate-6"></div>
                <div className="absolute rounded-xl -inset-4 bg-gradient-to-r from-purple-500/20 to-blue-500/20 -rotate-6"></div>
                <div className="relative w-full h-full overflow-hidden border-4 border-white shadow-xl dark:border-gray-700 rounded-xl">
                  <Image src="/about-me.png" alt="TCHANGAI Florentin Kybaloo" fill style={{ objectFit: "cover" }} />
                </div>
              </div>
            </motion.div>
          </div>
        </motion.section>

        {/* Education & Languages Section */}
        <motion.section
          className="mb-20"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {/* Education */}
            <div className="p-8 bg-white shadow-lg dark:bg-gray-800 rounded-xl">
              <h3 className="mb-6 text-2xl font-bold text-gray-800 dark:text-white">{t.about.education}</h3>
              <div className="space-y-4">
                <div className="pl-4 border-l-4 border-blue-500">
                  <h4 className="font-semibold text-gray-800 dark:text-white">{t.about.masterSoftwareArchitecture}</h4>
                  <p className="text-gray-600 dark:text-gray-400">2023 - 2025</p>
                </div>
                <div className="pl-4 border-l-4 border-blue-500">
                  <h4 className="font-semibold text-gray-800 dark:text-white">{t.about.licenceSoftwareEngineering}</h4>
                  <p className="text-gray-600 dark:text-gray-400">2020 - 2023</p>
                </div>
              </div>
            </div>

            {/* Languages & Values */}
            <div className="p-8 bg-white shadow-lg dark:bg-gray-800 rounded-xl">
              <h3 className="mb-6 text-2xl font-bold text-gray-800 dark:text-white">{t.about.languagesAndValues}</h3>
              <div className="mb-6">
                <h4 className="mb-3 font-semibold text-gray-700 dark:text-gray-300">{t.about.languages}</h4>
                <div className="flex flex-wrap gap-3">
                  <span className="px-3 py-1 text-sm text-blue-800 bg-blue-100 rounded-full dark:bg-blue-900/30 dark:text-blue-300">
                    {t.about.frenchNative}
                  </span>
                  <span className="px-3 py-1 text-sm text-blue-800 bg-blue-100 rounded-full dark:bg-blue-900/30 dark:text-blue-300">
                    {t.about.englishProfessional}
                  </span>
                </div>
              </div>
              <div>
                <h4 className="mb-3 font-semibold text-gray-700 dark:text-gray-300">{t.about.workValues}</h4>
                <ul className="space-y-1 text-sm text-gray-600 list-disc list-inside dark:text-gray-400">
                  <li>{t.about.cleanCode}</li>
                  <li>{t.about.userCenteredDesign}</li>
                  <li>{t.about.continuousLearning}</li>
                  <li>{t.about.collaborativeSolving}</li>
                  <li>{t.about.attentionToDetail}</li>
                </ul>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Professional Experience Section */}
        <motion.section
          className="mb-16"
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
        >
          <div className="mb-12 text-center">
            <h2 className="mb-4 text-3xl font-bold text-gray-800 dark:text-white">{t.experience.title}</h2>
            <div className="w-24 h-1 mx-auto bg-blue-500 rounded-full"></div>
            <p className="mt-4 text-lg text-gray-600 dark:text-gray-300">{t.experience.subtitle}</p>
          </div>

          <div className="flex flex-col gap-8 lg:flex-row">
            {/* Experience Timeline */}
            <div className="lg:w-1/3">
              <div className="space-y-4">
                {experiences.map((exp) => (
                  <button
                    key={exp.id}
                    onClick={() => setActiveExperience(exp.id)}
                    className={`w-full text-left p-6 rounded-xl border-2 transition-all duration-300 ${
                      activeExperience === exp.id
                        ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20 shadow-lg"
                        : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:border-blue-300 dark:hover:border-blue-600 shadow-md"
                    }`}
                  >
                    <div className="mb-1 font-semibold text-gray-900 dark:text-white">{exp.position}</div>
                    <div className="mb-1 font-medium text-blue-600 dark:text-blue-400">{exp.company}</div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">{exp.duration}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Experience Details */}
            <div className="lg:w-2/3">
              <motion.div
                key={activeExperience}
                className="p-8 bg-white shadow-lg dark:bg-gray-800 rounded-xl"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3 }}
              >
                <div className="mb-6">
                  <h3 className="mb-2 text-2xl font-bold text-gray-900 dark:text-white">{currentExperience.position}</h3>
                  <div className="mb-3 text-xl font-semibold text-blue-600 dark:text-blue-400">{currentExperience.company}</div>
                  <div className="flex flex-wrap gap-4 text-sm text-gray-600 dark:text-gray-300">
                    <span className="flex items-center">
                      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                      </svg>
                      {currentExperience.location}
                    </span>
                    <span className="flex items-center">
                      <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z" />
                      </svg>
                      {currentExperience.duration}
                    </span>
                  </div>
                </div>

                <p className="mb-6 leading-relaxed text-gray-700 dark:text-gray-300">{currentExperience.description}</p>

                <div className="mb-6">
                  <h4 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Réalisations clés</h4>
                  <ul className="space-y-3">
                    {currentExperience.achievements.map((achievement, index) => (
                      <li key={index} className="flex items-start">
                        <svg className="w-5 h-5 text-blue-500 mr-3 mt-0.5 flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z" />
                        </svg>
                        <span className="text-gray-700 dark:text-gray-300">{achievement}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">Technologies utilisées</h4>
                  <div className="flex flex-wrap gap-2">
                    {currentExperience.technologies.map((tech, index) => (
                      <span
                        key={index}
                        className="px-3 py-1 text-sm text-blue-800 border border-blue-200 rounded-full bg-gradient-to-r from-blue-100 to-purple-100 dark:from-blue-900/30 dark:to-purple-900/30 dark:text-blue-300 dark:border-blue-700"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </motion.section>
      </div>
    </main>
  );
}
