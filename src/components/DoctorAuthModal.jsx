import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Stethoscope, 
  User, 
  Mail, 
  Lock, 
  Phone, 
  Building2, 
  MapPin, 
  Award, 
  CheckCircle2, 
  Sparkles, 
  ArrowLeft, 
  Eye, 
  EyeOff, 
  ShieldCheck,
  LogIn,
  UserPlus,
  Clock,
  AlertCircle,
  Send,
  CheckCircle,
  Camera,
  UploadCloud,
  Loader2,
  Trash2,
  Image as ImageIcon,
  Globe,
  Navigation
} from 'lucide-react';
import { CITIES, SPECIALTIES, TREATMENT_TYPES, DOCTORS } from '../data/mockData';
import CityCombobox from './CityCombobox';
import { compressImage, addMediaItemToLibrary } from '../utils/imageCompressor';
import { uploadImageApi } from '../api';

export default function DoctorAuthModal({ 
  isOpen, 
  onClose, 
  onLoginSuccess, 
  onRegisterDoctor,
  doctorsList = DOCTORS, 
  citiesList = CITIES,
  onAddCity,
  initialMode = 'login',
  theme
}) {
  const [authMode, setAuthMode] = useState(initialMode || 'login'); // 'login' or 'signup'
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  // Login Form State
  const [forgotForm, setForgotForm] = useState({ identifier: '' });
  const [forgotSubmitted, setForgotSubmitted] = useState(false);
  const [loginForm, setLoginForm] = useState({
    identifier: 'tariq.hakeem@tabeebpedia.com', // email or whatsapp
    password: 'password123'
  });

  // Signup Form & Flow State
  const [signupStep, setSignupStep] = useState('form'); // 'form' | 'submitted'
  const [registeredDoctorData, setRegisteredDoctorData] = useState(null);

  // Custom Specialty input & notice state
  const [customSpecialtyInput, setCustomSpecialtyInput] = useState('');
  const [specialtyNotice, setSpecialtyNotice] = useState('');

  // Signup Form State
  const [signupForm, setSignupForm] = useState({
    name: '',
    title: 'ماہر نباض و معالج طب یونانی',
    email: '',
    password: '',
    confirmPassword: '',
    whatsapp: '',
    phone: '',
    city: '',
    cityName: '',
    treatmentType: 'طب یونانی',
    qualifications: '',
    councilRegNo: '',
    clinicName: '',
    address: '',
    googleLocation: '',
    socialLink: '',
    timing: 'روزانہ: شام 4:00 تا رات 9:00 (اتوار چھٹی)',
    fee: 500,
    onlineFee: 800,
    waitTime: '15 منٹ سے کم',
    languages: ['اردو', 'پنجابی'],
    memberships: ['قومی کونسل برائے طب (NCT)'],
    conditions: ['معدے کی تیزابیت و السر', 'جوڑوں کا درد اور عرق النساء', 'دائمی قبض و آئی بی ایس'],
    experience: 0,
    rating: 0,
    reviewsCount: 0,
      reviews: [],
    image: '/images/default_doctor.webp',
    specialties: ['امراض معدہ، گیس و تبخیر'],
    about: '',
    agreedToTerms: true
  });

  const [isDetectingLocation, setIsDetectingLocation] = useState(false);
  const [locationNotice, setLocationNotice] = useState('');

  // Validation helpers for progressive mandatory registration
  const containsUrdu = (text) => /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text || '');
  const isPureEnglish = (text) => /[a-zA-Z]/.test(text || '') && !containsUrdu(text || '');
  const isValidSocialLink = (url) => {
    const clean = (url || '').trim().toLowerCase();
    if (!clean) return false;
    return /(facebook\.com|fb\.com|fb\.watch|youtube\.com|youtu\.be)\/[^\s]+/i.test(clean);
  };
  const bioWordCount = signupForm.about.trim() ? signupForm.about.trim().split(/\s+/).filter(Boolean).length : 0;

  const isValidCouncilRegNo = (val) => /^QH-\d{3,8}-A$/i.test((val || '').trim());
  const councilDigits = (signupForm.councilRegNo || '').replace(/^QH-/i, '').replace(/-A$/i, '').replace(/[^0-9]/g, '');

  // Per-field validation booleans (for individual green checkmarks on every field)
  const isPhotoValid = Boolean(signupForm.image && signupForm.image !== '/images/default_doctor.webp');
  const isNameValid = Boolean(signupForm.name.trim().length >= 3 && !isPureEnglish(signupForm.name.trim()));
  const isEmailValid = Boolean(signupForm.email.trim().includes('@') && signupForm.email.trim().includes('.'));
  const isWhatsappValid = Boolean(signupForm.whatsapp.trim().replace(/[^0-9]/g, '').length >= 10);
  const isPasswordValid = Boolean(signupForm.password.length >= 6);
  const isConfirmPasswordValid = Boolean(signupForm.confirmPassword.length >= 6 && signupForm.password === signupForm.confirmPassword);
  const isClinicNameValid = Boolean(signupForm.clinicName.trim().length >= 3 && !isPureEnglish(signupForm.clinicName.trim()));
  const isCouncilRegValid = isValidCouncilRegNo(signupForm.councilRegNo);
  const isCityValid = Boolean((signupForm.cityName || signupForm.city).trim().length > 0 && !isPureEnglish((signupForm.cityName || '').trim()));
  const isAddressValid = Boolean(signupForm.address.trim().length >= 10 && !isPureEnglish(signupForm.address.trim()));
  const isGoogleLocationValid = Boolean(signupForm.googleLocation.trim().length >= 8);
  const isQualificationsValid = Boolean(signupForm.qualifications.trim().length >= 3);
  const isSocialLinkValid = isValidSocialLink(signupForm.socialLink);
  const isBioValid = Boolean(bioWordCount >= 50 && !isPureEnglish(signupForm.about.trim()));

  const step1Done = isPhotoValid;
  const step2Done = isNameValid && isEmailValid && isWhatsappValid && isPasswordValid && isConfirmPasswordValid;
  const step3Done = isClinicNameValid && isCouncilRegValid;
  const step4Done = isCityValid && isAddressValid;
  const step5Done = isQualificationsValid && isSocialLinkValid;
  const step6Done = isBioValid;
  const allStepsDone = step1Done && step2Done && step3Done && step4Done && step5Done && step6Done;

  const handleDetectGoogleLocation = () => {
    setLocationNotice('');
    if (!navigator.geolocation) {
      setLocationNotice('آپ کے براؤزر میں خودکار لوکیشن دستیاب نہیں، براہ کرم گوگل میپس لنک خود پیسٹ کریں۔');
      return;
    }
    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        const mapsUrl = `https://www.google.com/maps?q=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
        setSignupForm(prev => ({ ...prev, googleLocation: mapsUrl }));
        setLocationNotice('موجودہ گوگل لوکیشن کامیابی سے حاصل کر لی گئی!');
        setIsDetectingLocation(false);
      },
      () => {
        setLocationNotice('لوکیشن کی اجازت نہیں ملی۔ آپ گوگل میپس سے لوکیشن لنک کاپی کر کے یہاں پیسٹ کر سکتے ہیں۔');
        setIsDetectingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

    const [isUploadingSignupPhoto, setIsUploadingSignupPhoto] = useState(false);
  const [photoCompressionNotice, setPhotoCompressionNotice] = useState('');
  const signupFileInputRef = useRef(null);

  const handleSignupPhotoUpload = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    setIsUploadingSignupPhoto(true);
    setPhotoCompressionNotice('');
    try {
      const res = await compressImage(file, { maxDimension: 1280, quality: 0.82 });
      
      // Upload to server so file is saved to /uploads/ and added to media.json
      const uploadedUrl = (await uploadImageApi(res.file, {
        name: file.name,
        attachedTo: `طبیب رجسٹریشن: ${signupForm.name || 'نیا طبیب'}`,
        source: 'doctor_signup'
      })) || res.dataUrl;

      setSignupForm(prev => ({ ...prev, image: uploadedUrl }));
      
      await addMediaItemToLibrary({
        url: uploadedUrl,
        name: file.name,
        attachedTo: `طبیب رجسٹریشن: ${signupForm.name || 'نیا طبیب'}`
      });

      if (res.wasCompressed) {
        setPhotoCompressionNotice(`تصویر کا سائز کم کر کے محفوظ کر لیا گیا (${Math.round(res.compressedSize / 1024)} KB) اور میڈیا لائبریری میں شامل ہو گئی۔`);
      } else {
        setPhotoCompressionNotice('تصویر کامیابی سے محفوظ اور میڈیا لائبریری میں شامل ہو گئی۔');
      }
    } catch (err) {
      console.error(err);
      setErrorMessage('تصویر اپلوڈ کرنے میں مسئلہ آیا: ' + (err.message || ''));
    } finally {
      setIsUploadingSignupPhoto(false);
      if (signupFileInputRef.current) signupFileInputRef.current.value = '';
    }
  };

  const safeDoctors = (doctorsList && Array.isArray(doctorsList) && doctorsList.length > 0) ? doctorsList : DOCTORS;

  // Sync mode and reset errors whenever modal opens
  useEffect(() => {
    if (isOpen) {
      setAuthMode(initialMode || 'login');
      setSignupStep('form');
      setErrorMessage('');
      setSuccessMessage('');
      setRegisteredDoctorData(null);
    }
  }, [isOpen, initialMode]);

  // Handle Doctor Login
  
  const handleForgotSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');
    const identifier = forgotForm.identifier.trim();
    if (!identifier) {
      setErrorMessage('براہ کرم اپنا ای میل یا واٹس ایپ نمبر درج کریں۔');
      return;
    }
    
    // Save request to localStorage so AdminCMS can read it
    try {
      const existingReqs = JSON.parse(localStorage.getItem('tabeeb_password_requests') || '[]');
      existingReqs.push({
        id: Date.now().toString(),
        identifier,
        date: new Date().toISOString(),
        status: 'pending'
      });
      localStorage.setItem('tabeeb_password_requests', JSON.stringify(existingReqs));
    } catch(err) {}

    setForgotSubmitted(true);
  };


  const handleLoginSubmit = (e) => {
    e.preventDefault();
    setErrorMessage('');

    const identifier = loginForm.identifier.trim().toLowerCase();
    const password = loginForm.password.trim();

    if (!identifier || !password) {
      setErrorMessage('براہ کرم ای میل/واٹس ایپ اور پاس ورڈ درج کریں');
      return;
    }

    // Find doctor by email, whatsapp, or slug
    const foundDoctor = safeDoctors.find(doc => {
      if (!doc) return false;
      const matchEmail = doc.email && doc.email.toLowerCase() === identifier;
      const matchPhone = (doc.whatsapp && doc.whatsapp.includes(identifier)) || (doc.phone && doc.phone.includes(identifier));
      const matchSlug = doc.slug && doc.slug.toLowerCase() === identifier;
      return matchEmail || matchPhone || matchSlug;
    });

    if (foundDoctor) {
      if (!foundDoctor.password || foundDoctor.password === password) {
        setSuccessMessage('لاگ ان کامیاب! ڈیش بورڈ کھولا جا رہا ہے...');
        setTimeout(() => {
          onLoginSuccess(foundDoctor);
          onClose();
        }, 500);
      } else {
        setErrorMessage('پاس ورڈ درست نہیں ہے۔ براہ کرم دوبارہ کوشش کریں');
      }
    } else {
      setErrorMessage('یہ اکاؤنٹ موجود نہیں ہے۔ نیا اکاؤنٹ رجسٹر کریں۔');
    }
  };

  

  // Submit Doctor Registration directly (Sent to Admin for Review & Approval)
  const handleDirectRegistration = (e) => {
    e.preventDefault();
    setErrorMessage('');

    // 1. Mandatory Clear Profile Photo
    if (!signupForm.image || signupForm.image === '/images/default_doctor.webp') {
      setErrorMessage('براہ کرم اپنی صاف اور واضح انسانی تصویر پروفائل میں لگائیں جس میں آپ کا چہرہ واضح نظر آرہا ہو۔ یہاں اپنی تصویر لگائیں فرضی، لوگو یا کوئی اور تصویر نا لگائیں۔ بغیر صاف تصویر کے رجسٹریشن ممکن نہیں۔');
      return;
    }

    if (!signupForm.name.trim()) {
      setErrorMessage('براہ کرم اپنا پورا نام درج کریں');
      return;
    }

    if (isPureEnglish(signupForm.name.trim())) {
      setErrorMessage('براہ کرم اپنا نام صرف اردو رسم الخط میں درج فرمائیں (مثلاً: حکیم محمد احمد)');
      return;
    }
    if (!signupForm.email.trim() || !signupForm.email.includes('@')) {
      setErrorMessage('براہ کرم درست ای میل ایڈریس درج کریں');
      return;
    }
    if (!signupForm.whatsapp.trim() || signupForm.whatsapp.trim().replace(/[^0-9]/g, '').length < 10) {
      setErrorMessage('براہ کرم درست واٹس ایپ / رابطہ نمبر درج کریں');
      return;
    }
    if (!signupForm.password || signupForm.password.length < 6) {
      setErrorMessage('پاس ورڈ کم از کم 6 ہندسوں یا حروف پر مشتمل ہونا چاہیے');
      return;
    }
    if (signupForm.password !== signupForm.confirmPassword) {
      setErrorMessage('پاس ورڈز میں مطابقت نہیں ہے');
      return;
    }
    if (!signupForm.clinicName.trim()) {
      setErrorMessage('براہ کرم مطب / کلینک کا نام درج کریں');
      return;
    }
    if (isPureEnglish(signupForm.clinicName.trim())) {
      setErrorMessage('براہ کرم مطب / کلینک کا نام اردو زبان میں درج فرمائیں (مثلاً: الشفاء دواخانہ)');
      return;
    }
    if (!isValidCouncilRegNo(signupForm.councilRegNo)) {
      setErrorMessage('براہ کرم قومی کونسل برائے طب رجسٹریشن نمبر درست فارمیٹ (مثلاً: QH-45716-A) میں درج کریں');
      return;
    }
    if (signupForm.title && isPureEnglish(signupForm.title.trim())) {
      setErrorMessage('براہ کرم عنوان / ٹائٹل اردو زبان میں درج فرمائیں (مثلاً: ماہر نباض، معالج طب یونانی)');
      return;
    }
    if (!(signupForm.cityName || signupForm.city).trim()) {
      setErrorMessage('براہ کرم اپنا شہر (City) لازمی منتخب کریں');
      return;
    }
    if (!signupForm.address.trim() || signupForm.address.trim().length < 10) {
      setErrorMessage('براہ کرم مطب کا تفصیلی پتہ (Detailed Street Address) لازمی درج کریں');
      return;
    }
    if (isPureEnglish(signupForm.address.trim())) {
      setErrorMessage('براہ کرم مطب کا پتہ اردو زبان میں درج فرمائیں');
      return;
    }
    if (!signupForm.qualifications.trim() || signupForm.qualifications.trim().length < 3) {
      setErrorMessage('براہ کرم اپنی طبی اسناد، ڈگریاں اور تعلیم لازمی درج کریں');
      return;
    }
    if (!isValidSocialLink(signupForm.socialLink)) {
      setErrorMessage('براہ کرم اپنے فیس بک پیج / آئی ڈی یا یوٹیوب چینل کا درست لنک لازمی درج کریں');
      return;
    }
    if (bioWordCount < 50) {
      setErrorMessage(`براہ کرم معالج کا تفصیلی تعارف اور طریقہ علاج کم از کم 50 الفاظ میں تحریر کریں (موجودہ الفاظ: ${bioWordCount})`);
      return;
    }
    if (isPureEnglish(signupForm.about.trim())) {
      setErrorMessage('براہ کرم تعارف اور تفصیلات اردو زبان میں درج فرمائیں');
      return;
    }
    for (const spec of signupForm.specialties) {
      if (isPureEnglish(spec.trim())) {
        setErrorMessage(`براہ کرم مرض یا خصوصیت کا نام اردو میں درج فرمائیں: "${spec}"`);
        return;
      }
    }

    let finalCityName = signupForm.cityName || '';
    let finalCityId = signupForm.city || '';

    if (!finalCityName) {
      const cObj = (citiesList || CITIES).find(c => c.id === finalCityId);
      finalCityName = cObj ? cObj.name : finalCityId || 'لاہور';
    }

    if (finalCityName && isPureEnglish(finalCityName.trim())) {
      setErrorMessage('براہ کرم شہر کا نام صرف اردو زبان میں درج فرمائیں (مثلاً: لاہور، راولپنڈی)');
      return;
    }

    if (finalCityName && onAddCity) {
      const registeredCity = onAddCity(finalCityName);
      if (registeredCity) {
        finalCityId = registeredCity.id;
        finalCityName = registeredCity.name;
      }
    }

    const cleanSlug = signupForm.name.trim().toLowerCase().replace(/[\s\-_]+/g, '-').replace(/[^\w\u0600-\u06FF\-]+/g, '');

    const newDoctor = {
      id: Date.now(),
      name: signupForm.name.trim(),
      slug: cleanSlug || `tabeeb-${Date.now()}`,
      email: signupForm.email.trim(),
      password: signupForm.password || 'password123',
      title: signupForm.title.trim() || 'ماہر نباض و معالج طب یونانی',
      qualifications: signupForm.qualifications.trim() || 'فاضل طب والجراحت (FTJ)',
      councilRegNo: signupForm.councilRegNo.trim(),
      experience: Number(signupForm.experience) || 0,
      rating: 0,
      reviewsCount: 0,
      reviews: [],
      city: finalCityId || 'lahore',
      cityName: finalCityName || 'لاہور',
      specialties: signupForm.specialties.length > 0 ? signupForm.specialties : ['امراض معدہ، گیس و تبخیر'],
      treatmentType: signupForm.treatmentType || 'طب یونانی',
      clinicName: signupForm.clinicName.trim(),
      address: signupForm.address.trim() || `${finalCityName}، پاکستان`,
      googleLocation: signupForm.googleLocation.trim(),
      socialLink: signupForm.socialLink.trim(),
      facebook: /(facebook\.com|fb\.com|fb\.watch)/i.test(signupForm.socialLink) ? signupForm.socialLink.trim() : '',
      youtube: /(youtube\.com|youtu\.be)/i.test(signupForm.socialLink) ? signupForm.socialLink.trim() : '',
      timing: signupForm.timing.trim() || 'روزانہ: شام 4:00 تا رات 9:00',
      fee: Number(signupForm.fee) || 500,
      onlineFee: Number(signupForm.onlineFee) || 800,
      waitTime: signupForm.waitTime || '15 منٹ سے کم',
      languages: Array.isArray(signupForm.languages) ? signupForm.languages : ['اردو', 'پنجابی'],
      memberships: Array.isArray(signupForm.memberships) ? signupForm.memberships : ['قومی کونسل برائے طب (NCT)'],
      conditions: Array.isArray(signupForm.conditions) ? signupForm.conditions : ['معدے کی تیزابیت و السر', 'جوڑوں کا درد اور عرق النساء', 'دائمی قبض و آئی بی ایس'],
      phone: signupForm.phone.trim() || signupForm.whatsapp.trim() || '03001234567',
      whatsapp: signupForm.whatsapp.trim().replace(/[^0-9]/g, '') || signupForm.phone.trim().replace(/[^0-9]/g, '') || '923001234567',
      image: (signupForm.image && signupForm.image !== '/images/default_doctor.webp') ? signupForm.image : '/images/default_doctor.webp',
      isVerified: false,
      emailVerified: false,
      isApproved: false, // ⚠️ Pending Admin Approval
      status: 'pending', // ⚠️ 'pending' | 'active'
      isFeatured: false,
      appliedDate: new Date().toLocaleDateString('ur-PK', { year: 'numeric', month: 'long', day: 'numeric' }),
      about: signupForm.about.trim() || 'طب یونانی اور ہربل طریقہ علاج کے ذریعے مریضوں کی خدمت۔',
      services: ['مفت آن لائن رہنمائی', 'نبض شناسی و مزاج تشخیص', 'قدرتی ہربل نسخہ جات'],
      education: [
        { degree: signupForm.qualifications || 'فاضل طب والجراحت', institute: 'نیشنل کونسل فار طب منظور شدہ ادارہ' }
      ]
    };

    try {
      const saved = localStorage.getItem('tabeeb_doctors_data_v1');
      const current = (saved && saved !== 'undefined') ? JSON.parse(saved) : (doctorsList || DOCTORS);
      const updated = [newDoctor, ...current.filter(d => d.id !== newDoctor.id && d.email !== newDoctor.email)];
      localStorage.setItem('tabeeb_doctors_data_v1', JSON.stringify(updated));
    } catch (e) {}

    if (newDoctor.image && newDoctor.image !== '/images/default_doctor.webp') {
      try {
        addMediaItemToLibrary({
          url: newDoctor.image,
          name: `${newDoctor.name} - پروفائل تصویر`,
          attachedTo: `طبیب رجسٹریشن: ${newDoctor.name}`,
          doctorId: newDoctor.id
        });
      } catch (err) {}
    }

    if (onRegisterDoctor) {
      onRegisterDoctor(newDoctor);
    }

    setRegisteredDoctorData(newDoctor);
    setSignupStep('submitted');
  };

  const handleFinishAndOpenDashboard = () => {
    if (registeredDoctorData) {
      onLoginSuccess(registeredDoctorData, true);
      onClose();
    }
  };

  const toggleSpecialtySelection = (specName) => {
    setSpecialtyNotice('');
    setSignupForm(prev => {
      const exists = prev.specialties.includes(specName);
      if (exists) {
        return { ...prev, specialties: prev.specialties.filter(s => s !== specName) };
      } else {
        if (prev.specialties.length >= 3) {
          setSpecialtyNotice('آپ ایک وقت میں زیادہ سے زیادہ 3 امراض ہی منتخب کر سکتے ہیں۔');
          return prev;
        }
        return { ...prev, specialties: [...prev.specialties, specName] };
      }
    });
  };

  const handleAddCustomSpecialty = (e) => {
    if (e) e.preventDefault();
    const trimmed = customSpecialtyInput.trim();
    if (!trimmed) return;
    setSpecialtyNotice('');

    const containsUrdu = (text) => /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/.test(text || '');
    if (/[a-zA-Z]/.test(trimmed) && !containsUrdu(trimmed)) {
      setSpecialtyNotice('برائے مہربانی مرض یا شعبہ کا نام صرف اردو رسم الخط میں درج فرمائیں (مثلاً: جوڑوں کا درد، تبخیر معدہ)');
      return;
    }

    if (signupForm.specialties.length >= 3) {
      setSpecialtyNotice('زیادہ سے زیادہ 3 امراض منتخب ہو سکتے ہیں۔ نیا مرض شامل کرنے کے لیے پہلے کسی ایک کو ہٹائیں۔');
      return;
    }

    if (signupForm.specialties.includes(trimmed)) {
      setSpecialtyNotice('یہ مرض پہلے ہی فہرست میں منتخب ہے۔');
      return;
    }

    setSignupForm(prev => ({
      ...prev,
      specialties: [...prev.specialties, trimmed]
    }));
    setCustomSpecialtyInput('');
  };

  const handleRemoveSpecialty = (specToRemove) => {
    setSpecialtyNotice('');
    setSignupForm(prev => ({
      ...prev,
      specialties: prev.specialties.filter(s => s !== specToRemove)
    }));
  };

  const isNavy = theme === 'navy';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 text-right animate-in fade-in duration-200">
      
      {/* Modal Container */}
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden relative my-8">
        
        {/* Header Ribbon */}
        <div className={`p-6 ${isNavy ? 'bg-gradient-to-r from-[#0b1d3a] via-[#0f2952] to-[#1e3a8a]' : 'bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-900'} text-white relative`}>
          
          <button
            onClick={onClose}
            className="absolute top-5 left-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-amber-300 shadow-inner">
              <Stethoscope className="w-6 h-6" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1 bg-amber-400/20 text-amber-300 px-2.5 py-0.5 rounded-full text-[10px] font-bold font-sans">
                <ShieldCheck className="w-3 h-3" />
                <span>پورٹل برائے مستند اطباء و حکماء</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold font-h2 text-white mt-1">
                {authMode === 'login' ? 'طبیب لاگ ان (Doctor Portal)' : 'بطور طبیب شمولیت و رجسٹریشن'}
              </h2>
            </div>
          </div>

          {/* Mode Switch Tabs (hidden if in submitted step) */}
          {signupStep !== 'submitted' && (
            <div className="flex items-center gap-2 mt-6 bg-black/25 p-1 rounded-2xl border border-white/10 text-xs font-simple font-bold">
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login');
                  setErrorMessage('');
                  setSuccessMessage('');
                }}
                className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-2 transition-all ${
                  authMode === 'login'
                    ? 'bg-white text-slate-900 shadow-md'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <LogIn className="w-4 h-4" />
                <span>لاگ ان کریں (Sign In)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setAuthMode('signup');
                  setSignupStep('form');
                  setErrorMessage('');
                  setSuccessMessage('');
                }}
                className={`flex-1 py-2 rounded-xl flex items-center justify-center gap-2 transition-all ${
                  authMode === 'signup'
                    ? 'bg-white text-slate-900 shadow-md'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                <span>نئی رجسٹریشن (Register)</span>
              </button>
            </div>
          )}

        </div>

        {/* Status Messages */}
        {errorMessage && (
          <div className="m-5 p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
            <span>⚠️ {errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="m-5 p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* ========================================================= */}
        {/* TAB 1: LOGIN FORM */}
        {/* ========================================================= */}
        {authMode === 'login' && (
          <div className="p-6 sm:p-8 space-y-6">
            
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 font-simple">
                  ای میل ایڈریس یا واٹس ایپ نمبر:
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={loginForm.identifier}
                    onChange={(e) => setLoginForm({ ...loginForm, identifier: e.target.value })}
                    placeholder="مثال: tariq.hakeem@tabeebpedia.com یا 03001234567"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl pr-10 pl-4 py-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5 font-simple">
                  پاس ورڈ (Password):
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginForm.password}
                    onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                    placeholder="اپنا پاس ورڈ درج کریں"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl pr-10 pl-10 py-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute left-3.5 top-3.5 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 font-sans">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input type="checkbox" defaultChecked className="rounded text-blue-600" />
                  <span>مجھے لاگ ان رکھیں</span>
                </label>
                <button
                  type="button"
                  onClick={() => setAuthMode('forgot')}
                  className="text-blue-600 hover:underline"
                >
                  پاس ورڈ بھول گئے؟
                </button>
              </div>

              <button
                type="submit"
                className={`w-full ${isNavy ? 'bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800' : 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800'} text-white font-bold py-3.5 rounded-2xl text-sm transition-all shadow-md font-h2 active:scale-98`}
              >
                ڈیش بورڈ میں داخل ہوں (Login)
              </button>
            </form>

            

          </div>
        )}

        
        {/* ========================================================= */}
        {/* FORGOT PASSWORD FLOW */}
        {/* ========================================================= */}
        {authMode === 'forgot' && (
          <div className="p-6">
            {!forgotSubmitted ? (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div className="text-center mb-6">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Lock className="w-6 h-6 text-blue-600" />
                  </div>
                  <h3 className="font-bold text-slate-800 font-simple text-lg">پاسورڈ بھول گئے؟</h3>
                  <p className="text-xs text-slate-500 mt-2 font-simple leading-relaxed">اپنا رجسٹرڈ ای میل یا واٹس ایپ نمبر درج کریں۔ ایڈمن کو پاسورڈ ری سیٹ کی درخواست بھیجی جائے گی۔</p>
                </div>

                <div>
                  <label className="block text-slate-700 font-bold mb-1.5 text-xs font-simple">ای میل یا واٹس ایپ نمبر *</label>
                  <div className="relative">
                    <User className="absolute right-3.5 top-3.5 w-4 h-4 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={forgotForm.identifier}
                      onChange={(e) => setForgotForm({ ...forgotForm, identifier: e.target.value })}
                      placeholder="e.g. 03001234567 یا email@domain.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl pr-10 pl-4 py-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                    />
                  </div>
                </div>

                {errorMessage && (
                  <div className="p-3 bg-red-50 border border-red-100 rounded-xl flex gap-2 items-start animate-in fade-in duration-300">
                    <AlertCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <p className="text-[11px] text-red-700 font-bold font-simple">{errorMessage}</p>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3.5 rounded-2xl transition-all shadow-md shadow-blue-200 flex items-center justify-center gap-2 text-sm font-simple mt-4"
                >
                  <Send className="w-4 h-4" />
                  درخواست بھیجیں
                </button>
                
                <div className="text-center mt-4">
                  <button 
                    type="button" 
                    onClick={() => { setAuthMode('login'); setErrorMessage(''); }}
                    className="text-xs text-slate-500 hover:text-slate-700 font-bold font-simple inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3 h-3" />
                    واپس لاگ ان پر جائیں
                  </button>
                </div>
              </form>
            ) : (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-in zoom-in">
                  <CheckCircle className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-slate-800 mb-2 font-simple">درخواست بھیج دی گئی!</h3>
                <p className="text-xs text-slate-600 mb-6 font-simple leading-relaxed">
                  آپ کے پاسورڈ کی درخواست ایڈمن کو موصول ہو گئی ہے۔ براہ کرم انتظار کریں، ایڈمن جلد آپ سے رابطہ کرے گا یا آپ کو نیا پاسورڈ فراہم کر دے گا۔
                </p>
                <button
                  onClick={() => { setAuthMode('login'); setForgotSubmitted(false); }}
                  className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-xl text-xs transition-colors font-simple"
                >
                  لاگ ان پیج پر واپس جائیں
                </button>
              </div>
            )}
          </div>
        )}


        {/* ========================================================= */}
        {/* TAB 2: DIRECT DOCTOR REGISTRATION FORM */}
        {/* ========================================================= */}
        {authMode === 'signup' && signupStep === 'form' && (
          <form onSubmit={handleDirectRegistration} className="p-6 sm:p-8 space-y-4 max-h-[70vh] overflow-y-auto">
            
            {/* Urdu Language Guidelines Notice */}
            <div className="bg-emerald-50 border border-emerald-300/80 rounded-2xl p-4 flex items-start gap-3 shadow-xs">
              <div className="p-2 bg-emerald-100 text-emerald-800 rounded-xl shrink-0">
                <Sparkles className="w-5 h-5 text-emerald-600" />
              </div>
              <div className="text-xs space-y-1">
                <h4 className="font-bold text-emerald-950 font-simple flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>لازمی ہدایت برائے رجسٹریشن (صرف اردو زبان):</span>
                </h4>
                <p className="text-emerald-800 font-simple leading-relaxed">
                  طبیب پیڈیا قومی طبی انسائیکلوپیڈیا ہے۔ تمام معالجین سے گزارش ہے کہ <strong>اپنا نام، مطب/کلینک کا نام، پتہ، شہر، تعارف، ڈگری اور خدمات تمام تفصیلات لازمی طور پر اردو زبان میں درج فرمائیں</strong>۔
                </p>
              </div>
            </div>

            {/* Progressive Completion Bar */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 text-[11px] font-simple">
              <span className="font-bold text-slate-700">
                رجسٹریشن مراحل (ہر لازمی مرحلہ مکمل کرنے پر اگلا خانہ خود بخود کھل جائے گا):
              </span>
              <div className="flex items-center gap-1.5">
                {[step1Done, step2Done, step3Done, step4Done, step5Done, step6Done].map((done, idx) => (
                  <span
                    key={idx}
                    className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold border transition-all ${
                      done
                        ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                        : 'bg-white text-slate-400 border-slate-200'
                    }`}
                  >
                    {done ? '✓' : idx + 1}
                  </span>
                ))}
              </div>
            </div>

            {/* ===================================================== */}
            {/* STEP 1: MANDATORY CLEAR PROFILE PICTURE */}
            {/* ===================================================== */}
            <div className={`rounded-2xl p-4 border-2 transition-all space-y-3 ${step1Done ? 'bg-emerald-50/40 border-emerald-400' : 'bg-amber-50/40 border-amber-300'}`}>
              <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${step1Done ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'}`}>
                    {step1Done ? '✓' : '1'}
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 font-simple">
                    مرحلہ 1: واضح انسانی پروفائل تصویر (لازمی) *
                  </h4>
                </div>
                {step1Done ? (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1 font-simple">
                    <CheckCircle className="w-3.5 h-3.5" />
                    مکمل
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full font-simple">
                    لازمی اپلوڈ کریں
                  </span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-emerald-500/40 shadow-xs bg-white shrink-0 flex items-center justify-center">
                  <img
                    src={signupForm.image || '/images/default_doctor.webp'}
                    alt="Profile Preview"
                    className="w-full h-full object-cover"
                    onError={(e) => { e.target.src = '/images/default_doctor.webp'; }}
                  />
                  {isUploadingSignupPhoto && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white">
                      <Loader2 className="w-5 h-5 animate-spin" />
                    </div>
                  )}
                </div>

                <div className="flex-1 space-y-1.5 text-center sm:text-right">
                  <p className="text-xs font-bold text-red-700 leading-relaxed font-simple">
                    ⚠️ براہ کرم اپنی صاف اور واضح انسانی تصویر پروفائل میں لگائیں جس میں آپ کا چہرہ واضح نظر آرہا ہو۔ یہاں اپنی تصویر لگائیں فرضی، لوگو یا کوئی اور تصویر نا لگائیں۔ بغیر صاف تصویر کے رجسٹریشن ممکن نہیں۔
                  </p>
                  <p className="text-[11px] text-slate-500 leading-tight">
                    1MB یا زیادہ سائز کی تصویر سسٹم خودکار طور پر کمپریس کر کے محفوظ کر لے گا۔
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                    <input
                      type="file"
                      ref={signupFileInputRef}
                      onChange={handleSignupPhotoUpload}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={isUploadingSignupPhoto}
                      onClick={() => signupFileInputRef.current?.click()}
                      className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white rounded-xl text-xs font-bold transition-all shadow-xs flex items-center gap-1.5"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>اپنی صاف تصویر اپلوڈ کریں</span>
                    </button>

                    {signupForm.image && signupForm.image !== '/images/default_doctor.webp' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSignupForm(prev => ({ ...prev, image: '/images/default_doctor.webp' }));
                          setPhotoCompressionNotice('');
                        }}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600 rounded-xl text-xs font-bold transition-all border border-slate-200"
                      >
                        تصویر ہٹائیں
                      </button>
                    )}
                  </div>

                  {photoCompressionNotice && (
                    <p className="text-[11px] text-emerald-700 font-bold font-simple pt-1 flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{photoCompressionNotice}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* ===================================================== */}
            {/* STEP 2: PERSONAL & ACCOUNT INFO */}
            {/* ===================================================== */}
            <div className={`rounded-2xl p-4 border-2 transition-all space-y-4 ${
              !step1Done
                ? 'bg-slate-100/80 border-slate-200 opacity-55 pointer-events-none select-none'
                : step2Done
                  ? 'bg-emerald-50/30 border-emerald-400'
                  : 'bg-white border-blue-300 shadow-xs'
            }`}>
              <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${step2Done ? 'bg-emerald-600 text-white' : step1Done ? 'bg-blue-600 text-white' : 'bg-slate-300 text-slate-600'}`}>
                    {step2Done ? '✓' : '2'}
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 font-simple">
                    مرحلہ 2: نام، رابطہ اور اکاؤنٹ کی معلومات (لازمی) *
                  </h4>
                </div>
                {!step1Done ? (
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 font-simple">
                    <Lock className="w-3 h-3" /> پہلے تصویر اپلوڈ کریں
                  </span>
                ) : step2Done ? (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1 font-simple">
                    <CheckCircle className="w-3.5 h-3.5" /> مکمل
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                    <span>پورا نام (مع القاب - صرف اردو میں): *</span>
                    {isNameValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                    <input
                      type="text"
                      required
                      disabled={!step1Done}
                      value={signupForm.name}
                      onChange={(e) => setSignupForm({ ...signupForm, name: e.target.value })}
                      placeholder="مثال: حکیم محمد احمد صدیقی"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-simple font-bold"
                    />
                  </div>
                  {signupForm.name && isPureEnglish(signupForm.name) && (
                    <p className="text-[11px] text-amber-700 mt-1 font-simple">
                      ⚠️ برائے مہربانی اپنا نام صرف اردو رسم الخط میں لکھیں۔
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 font-simple">
                    طبیب کا عنوان / ٹائٹل:
                  </label>
                  <input
                    type="text"
                    disabled={!step1Done}
                    value={signupForm.title}
                    onChange={(e) => setSignupForm({ ...signupForm, title: e.target.value })}
                    placeholder="مثال: ماہر نباض، معالج قانون مفرد اعضاء"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-simple"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                    <span>ای میل ایڈریس (Email Address): *</span>
                    {isEmailValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                    <input
                      type="email"
                      required
                      disabled={!step1Done}
                      value={signupForm.email}
                      onChange={(e) => setSignupForm({ ...signupForm, email: e.target.value })}
                      placeholder="doctor@example.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                    <span>واٹس ایپ / رابطہ نمبر: *</span>
                    {isWhatsappValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                    <input
                      type="tel"
                      required
                      disabled={!step1Done}
                      value={signupForm.whatsapp}
                      onChange={(e) => setSignupForm({ ...signupForm, whatsapp: e.target.value })}
                      placeholder="03001234567"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                    <span>پاس ورڈ (کم از کم 6 ہندسے): *</span>
                    {isPasswordValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      disabled={!step1Done}
                      value={signupForm.password}
                      onChange={(e) => setSignupForm({ ...signupForm, password: e.target.value })}
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                    />
                  </div>
                </div>

                <div>
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                    <span>پاس ورڈ کی تصدیق: *</span>
                    {isConfirmPasswordValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      disabled={!step1Done}
                      value={signupForm.confirmPassword}
                      onChange={(e) => setSignupForm({ ...signupForm, confirmPassword: e.target.value })}
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                    />
                  </div>
                  {signupForm.confirmPassword && signupForm.password !== signupForm.confirmPassword && (
                    <p className="text-[11px] text-red-600 mt-1 font-simple">⚠️ پاس ورڈز آپس میں نہیں مل رہے</p>
                  )}
                </div>
              </div>
            </div>

            {/* ===================================================== */}
            {/* STEP 3: CLINIC NAME & COUNCIL REG NO */}
            {/* ===================================================== */}
            <div className={`rounded-2xl p-4 border-2 transition-all space-y-4 ${
              !(step1Done && step2Done)
                ? 'bg-slate-100/80 border-slate-200 opacity-55 pointer-events-none select-none'
                : step3Done
                  ? 'bg-emerald-50/30 border-emerald-400'
                  : 'bg-white border-blue-300 shadow-xs'
            }`}>
              <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${step3Done ? 'bg-emerald-600 text-white' : (step1Done && step2Done) ? 'bg-blue-600 text-white' : 'bg-slate-300 text-slate-600'}`}>
                    {step3Done ? '✓' : '3'}
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 font-simple">
                    مرحلہ 3: مطب / کلینک اور قومی کونسل رجسٹریشن نمبر (لازمی) *
                  </h4>
                </div>
                {!(step1Done && step2Done) ? (
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 font-simple">
                    <Lock className="w-3 h-3" /> پہلے مرحلہ 2 مکمل کریں
                  </span>
                ) : step3Done ? (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1 font-simple">
                    <CheckCircle className="w-3.5 h-3.5" /> مکمل
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                    <span>مطب / کلینک کا نام (Clinic Name - صرف اردو میں): *</span>
                    {isClinicNameValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </label>
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                    <input
                      type="text"
                      required
                      disabled={!(step1Done && step2Done)}
                      value={signupForm.clinicName}
                      onChange={(e) => setSignupForm({ ...signupForm, clinicName: e.target.value })}
                      placeholder="مثال: الشفاء مطب و ہربل ریسرچ سینٹر"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-simple"
                    />
                  </div>
                  {signupForm.clinicName && isPureEnglish(signupForm.clinicName) && (
                    <p className="text-[11px] text-amber-700 mt-1 font-simple">
                      ⚠️ برائے مہربانی مطب کا نام صرف اردو رسم الخط میں لکھیں۔
                    </p>
                  )}
                </div>

                <div>
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                    <span>قومی کونسل برائے طب رجسٹریشن نمبر (Council Reg No): *</span>
                    {isCouncilRegValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </label>
                  <div
                    dir="ltr"
                    className="flex items-center bg-slate-50 border border-slate-200 rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-blue-500"
                  >
                    <span className="px-3 py-2.5 bg-slate-200/80 text-slate-800 font-mono text-xs font-bold select-none border-r border-slate-200">
                      QH-
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={8}
                      disabled={!(step1Done && step2Done)}
                      value={councilDigits}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^0-9]/g, '').slice(0, 8);
                        setSignupForm({
                          ...signupForm,
                          councilRegNo: digits ? `QH-${digits}-A` : ''
                        });
                      }}
                      placeholder="45716"
                      className="flex-1 bg-transparent px-3 py-2.5 text-xs text-slate-900 font-mono font-bold text-center focus:outline-none tracking-wider"
                    />
                    <span className="px-3 py-2.5 bg-slate-200/80 text-slate-800 font-mono text-xs font-bold select-none border-l border-slate-200">
                      -A
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1 font-simple">
                    صرف درمیان کے ہندسے درج کریں (مکمل فارمیٹ: <span dir="ltr" className="font-mono font-bold text-slate-700">{councilDigits ? `QH-${councilDigits}-A` : 'QH-45716-A'}</span>)
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-simple">
                  طریقہ علاج (System of Medicine): *
                </label>
                <select
                  disabled={!(step1Done && step2Done)}
                  value={signupForm.treatmentType}
                  onChange={(e) => setSignupForm({ ...signupForm, treatmentType: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-simple font-bold"
                >
                  {TREATMENT_TYPES.map((t, idx) => (
                    <option key={idx} value={t}>{t}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* ===================================================== */}
            {/* STEP 4: CITY, DETAILED ADDRESS & GOOGLE LOCATION */}
            {/* ===================================================== */}
            <div className={`rounded-2xl p-4 border-2 transition-all space-y-4 ${
              !(step1Done && step2Done && step3Done)
                ? 'bg-slate-100/80 border-slate-200 opacity-55 pointer-events-none select-none'
                : step4Done
                  ? 'bg-emerald-50/30 border-emerald-400'
                  : 'bg-white border-blue-300 shadow-xs'
            }`}>
              <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${step4Done ? 'bg-emerald-600 text-white' : (step1Done && step2Done && step3Done) ? 'bg-blue-600 text-white' : 'bg-slate-300 text-slate-600'}`}>
                    {step4Done ? '✓' : '4'}
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 font-simple">
                    مرحلہ 4: شہر، تفصیلی پتہ اور گوگل لوکیشن (لازمی) *
                  </h4>
                </div>
                {!(step1Done && step2Done && step3Done) ? (
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 font-simple">
                    <Lock className="w-3 h-3" /> پہلے مرحلہ 3 مکمل کریں
                  </span>
                ) : step4Done ? (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1 font-simple">
                    <CheckCircle className="w-3.5 h-3.5" /> مکمل
                  </span>
                ) : null}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                    <span>شہر (City - انتخاب یا نیا شامل کریں): *</span>
                    {isCityValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </label>
                  <CityCombobox
                    value={signupForm.city}
                    cityName={signupForm.cityName}
                    citiesList={citiesList || CITIES}
                    onChange={({ id, name }) => {
                      setSignupForm(prev => ({ ...prev, city: id, cityName: name }));
                    }}
                    onAddNewCity={(cityName) => {
                      if (onAddCity) {
                        return onAddCity(cityName);
                      }
                      return null;
                    }}
                  />
                </div>

                <div>
                  <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                    <span>گوگل لوکیشن (Google Maps Location):</span>
                    {isGoogleLocationValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </label>
                  <div className="flex items-center gap-1.5">
                    <div className="relative flex-1">
                      <MapPin className="w-4 h-4 text-emerald-600 absolute right-3 top-2.5" />
                      <input
                        type="text"
                        disabled={!(step1Done && step2Done && step3Done)}
                        value={signupForm.googleLocation}
                        onChange={(e) => setSignupForm({ ...signupForm, googleLocation: e.target.value })}
                        placeholder="گوگل میپس لنک پیسٹ کریں یا بٹن دبائیں"
                        dir="ltr"
                        className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={!(step1Done && step2Done && step3Done) || isDetectingLocation}
                      onClick={handleDetectGoogleLocation}
                      title="موجودہ GPS لوکیشن حاصل کریں"
                      className="px-2.5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
                    >
                      {isDetectingLocation ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Navigation className="w-3.5 h-3.5" />}
                      <span>GPS</span>
                    </button>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        [signupForm.clinicName, signupForm.address, signupForm.cityName].filter(Boolean).join(' ') || 'Pakistan'
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="گوگل میپس کھولیں اور لنک کاپی کریں"
                      className="px-2.5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>میپس</span>
                    </a>
                  </div>
                  {locationNotice && (
                    <p className="text-[11px] text-emerald-700 mt-1 font-simple">{locationNotice}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                  <span>تفصیلی پتہ (Detailed Street Address - صرف اردو میں): *</span>
                  {isAddressValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                  <input
                    type="text"
                    required
                    disabled={!(step1Done && step2Done && step3Done)}
                    value={signupForm.address}
                    onChange={(e) => setSignupForm({ ...signupForm, address: e.target.value })}
                    placeholder="مثال: دکان نمبر 4، مین بازار، بالمقابل جناح ہسپتال، لاہور"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-simple"
                  />
                </div>
                {signupForm.address && isPureEnglish(signupForm.address) && (
                  <p className="text-[11px] text-amber-700 mt-1 font-simple">
                    ⚠️ برائے مہربانی مطب کا تفصیلی پتہ اردو زبان میں درج فرمائیں۔
                  </p>
                )}
              </div>
            </div>

            {/* ===================================================== */}
            {/* STEP 5: QUALIFICATIONS & SOCIAL MEDIA LINK */}
            {/* ===================================================== */}
            <div className={`rounded-2xl p-4 border-2 transition-all space-y-4 ${
              !(step1Done && step2Done && step3Done && step4Done)
                ? 'bg-slate-100/80 border-slate-200 opacity-55 pointer-events-none select-none'
                : step5Done
                  ? 'bg-emerald-50/30 border-emerald-400'
                  : 'bg-white border-blue-300 shadow-xs'
            }`}>
              <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${step5Done ? 'bg-emerald-600 text-white' : (step1Done && step2Done && step3Done && step4Done) ? 'bg-blue-600 text-white' : 'bg-slate-300 text-slate-600'}`}>
                    {step5Done ? '✓' : '5'}
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 font-simple">
                    مرحلہ 5: طبی اسناد، ڈگریاں اور فیس بک / یوٹیوب لنک (لازمی) *
                  </h4>
                </div>
                {!(step1Done && step2Done && step3Done && step4Done) ? (
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 font-simple">
                    <Lock className="w-3 h-3" /> پہلے مرحلہ 4 مکمل کریں
                  </span>
                ) : step5Done ? (
                  <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2.5 py-0.5 rounded-full flex items-center gap-1 font-simple">
                    <CheckCircle className="w-3.5 h-3.5" /> مکمل
                  </span>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                  <span>طبی اسناد، ڈگریاں و تعلیم (Medical / Tibbi Degrees): *</span>
                  <span className="flex items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 font-sans">اسناد و قابلیت</span>
                    {isQualificationsValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                  </span>
                </label>
                <input
                  type="text"
                  required
                  disabled={!(step1Done && step2Done && step3Done && step4Done)}
                  value={signupForm.qualifications}
                  onChange={(e) => setSignupForm({ ...signupForm, qualifications: e.target.value })}
                  placeholder="مثال: فاضل طب والجراحت (FTJ)، BEMS، DHMS"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-simple"
                />
                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  <span className="text-[10px] text-slate-400 font-simple">فوری ڈگری منتخب کریں:</span>
                  {[
                    'فاضل طب والجراحت (FTJ)',
                    'BEMS (بیچلر آف ایسٹرن میڈیسن)',
                    'DHMS',
                    'ایم فل طب و حکمت',
                    'تخصص فی الطب'
                  ].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      onClick={() => {
                        const currentParts = signupForm.qualifications ? signupForm.qualifications.split('،').map(s => s.trim()).filter(Boolean) : [];
                        if (!currentParts.includes(deg)) {
                          const nextVal = currentParts.length > 0 ? `${signupForm.qualifications}، ${deg}` : deg;
                          setSignupForm(prev => ({ ...prev, qualifications: nextVal }));
                        }
                      }}
                      className="text-[10px] bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-300 text-slate-700 px-2 py-0.5 rounded-lg border border-slate-200 transition-colors"
                    >
                      + {deg}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center justify-between text-xs font-bold text-slate-700 mb-1 font-simple">
                  <span>فیس بک پیج / آئی ڈی یا یوٹیوب چینل کا لنک (لازمی): *</span>
                  {isSocialLinkValid && <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />}
                </label>
                <div className="relative">
                  <Globe className="w-4 h-4 text-blue-600 absolute right-3 top-3" />
                  <input
                    type="url"
                    required
                    disabled={!(step1Done && step2Done && step3Done && step4Done)}
                    value={signupForm.socialLink}
                    onChange={(e) => setSignupForm({ ...signupForm, socialLink: e.target.value })}
                    placeholder="https://facebook.com/yourpage یا https://youtube.com/@yourchannel"
                    dir="ltr"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                  />
                </div>
                {signupForm.socialLink && !isValidSocialLink(signupForm.socialLink) && (
                  <p className="text-[11px] text-amber-700 mt-1 font-simple">
                    ⚠️ براہ کرم درست Facebook یا YouTube لنک درج کریں (مثلاً: https://facebook.com/username یا https://youtube.com/@channel)
                  </p>
                )}
              </div>
            </div>

            {/* ===================================================== */}
            {/* STEP 6: MANDATORY DOCTOR BIO (MIN 100 WORDS) */}
            {/* ===================================================== */}
            <div className={`rounded-2xl p-4 border-2 transition-all space-y-3 ${
              !(step1Done && step2Done && step3Done && step4Done && step5Done)
                ? 'bg-slate-100/80 border-slate-200 opacity-55 pointer-events-none select-none'
                : step6Done
                  ? 'bg-emerald-50/30 border-emerald-400'
                  : 'bg-white border-blue-300 shadow-xs'
            }`}>
              <div className="flex items-center justify-between border-b border-slate-200/70 pb-2">
                <div className="flex items-center gap-2">
                  <span className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center ${step6Done ? 'bg-emerald-600 text-white' : (step1Done && step2Done && step3Done && step4Done && step5Done) ? 'bg-blue-600 text-white' : 'bg-slate-300 text-slate-600'}`}>
                    {step6Done ? '✓' : '6'}
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-slate-800 font-simple">
                    مرحلہ 6: معالج کا تفصیلی تعارف اور طریقہ علاج (کم از کم 50 الفاظ - لازمی) *
                  </h4>
                </div>
                {!(step1Done && step2Done && step3Done && step4Done && step5Done) ? (
                  <span className="text-[11px] text-slate-500 flex items-center gap-1 font-simple">
                    <Lock className="w-3 h-3" /> پہلے مرحلہ 5 مکمل کریں
                  </span>
                ) : (
                  <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full font-simple ${
                    bioWordCount >= 50 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {bioWordCount} / 50 الفاظ {bioWordCount >= 50 ? '✓' : ''}
                  </span>
                )}
              </div>

              <textarea
                rows={5}
                required
                disabled={!(step1Done && step2Done && step3Done && step4Done && step5Done)}
                value={signupForm.about}
                onChange={(e) => setSignupForm({ ...signupForm, about: e.target.value })}
                placeholder="اپنے مطب کی تاریخ، تعلیمی پس منظر، طریقہ علاج (طب یونانی / قانون مفرد اعضاء / ہربل)، خاص مہارت اور مریضوں کے لیے خدمات کم از کم 50 اردو الفاظ میں تفصیل سے تحریر فرمائیں..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-simple leading-relaxed"
              />
              {signupForm.about && isPureEnglish(signupForm.about) && (
                <p className="text-[11px] text-amber-700 font-simple">
                  ⚠️ براہ کرم اپنا تعارف اردو زبان میں تحریر فرمائیں۔
                </p>
              )}
              {bioWordCount > 0 && bioWordCount < 50 && (
                <p className="text-[11px] text-amber-700 font-simple">
                  مزید کم از کم <strong>{50 - bioWordCount}</strong> الفاظ لکھیں تاکہ رجسٹریشن بٹن فعال ہو سکے۔
                </p>
              )}
            </div>

            {/* Optional Extra Clinic Details (Experience, Fees) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-simple">
                  طبی تجربہ (سال):
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={signupForm.experience}
                  onChange={(e) => setSignupForm({ ...signupForm, experience: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-simple">
                  مطب وزٹ فیس (روپے):
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={signupForm.fee}
                  onChange={(e) => setSignupForm({ ...signupForm, fee: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-simple">
                  آن لائن ویڈیو فیس:
                </label>
                <input
                  type="number"
                  min={0}
                  step={100}
                  value={signupForm.onlineFee}
                  onChange={(e) => setSignupForm({ ...signupForm, onlineFee: Number(e.target.value) })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                />
              </div>
            </div>

            {/* Wait Time & Languages */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-simple">
                  اوسط انتظار کا وقت (Average Wait Time):
                </label>
                <select
                  value={signupForm.waitTime}
                  onChange={(e) => setSignupForm({ ...signupForm, waitTime: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 font-sans"
                >
                  <option value="15 منٹ سے کم">15 منٹ سے کم (Under 15 Min)</option>
                  <option value="15 تا 30 منٹ">15 تا 30 منٹ</option>
                  <option value="فوری معائنہ (بغیر انتظار)">فوری معائنہ (بغیر انتظار)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 font-simple">
                  بولی جانے والی زبانیں (Languages Spoken):
                </label>
                <div className="flex flex-wrap gap-2 pt-1 text-xs">
                  {['اردو', 'پنجابی', 'انگریزی', 'پشتو', 'سندھی', 'سرائیکی'].map((lang) => {
                    const isChecked = signupForm.languages.includes(lang);
                    return (
                      <button
                        type="button"
                        key={lang}
                        onClick={() => {
                          const current = [...signupForm.languages];
                          if (isChecked) {
                            if (current.length > 1) {
                              setSignupForm({ ...signupForm, languages: current.filter(l => l !== lang) });
                            }
                          } else {
                            setSignupForm({ ...signupForm, languages: [...current, lang] });
                          }
                        }}
                        className={`px-2.5 py-1 rounded-lg border text-xs font-simple transition-colors ${
                          isChecked 
                            ? 'bg-blue-600 text-white border-blue-600' 
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {lang} {isChecked && '✓'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Specialties Picker (Max 3) */}
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-800 font-simple flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>خاص مہارت و امراض (زیادہ سے زیادہ 3 امراض منتخب کریں):</span>
                </label>
                <span className="text-[11px] font-sans font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-full">
                  {signupForm.specialties.length} / 3 منتخب
                </span>
              </div>

              {specialtyNotice && (
                <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 p-2 rounded-xl font-bold">
                  ⚠️ {specialtyNotice}
                </div>
              )}

              {/* Selected Chips */}
              {signupForm.specialties.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {signupForm.specialties.map((spec, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 bg-blue-600 text-white text-xs font-bold px-3 py-1 rounded-full shadow-xs"
                    >
                      <span>{spec}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveSpecialty(spec)}
                        className="hover:bg-blue-700 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}

              {/* Quick Preset Buttons */}
              <div className="flex flex-wrap gap-1.5 pt-1 max-h-32 overflow-y-auto">
                {SPECIALTIES.filter(s => s.id !== 'all').map(spec => {
                  const isSelected = signupForm.specialties.includes(spec.name);
                  const isMaxReached = signupForm.specialties.length >= 3 && !isSelected;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      disabled={isMaxReached}
                      onClick={() => toggleSpecialtySelection(spec.name)}
                      className={`text-[11px] px-2.5 py-1 rounded-xl transition-all flex items-center gap-1 ${
                        isSelected
                          ? 'bg-blue-600 text-white font-bold shadow-xs'
                          : isMaxReached
                            ? 'bg-white text-slate-400 border border-slate-100 opacity-50 cursor-not-allowed'
                            : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-400'
                      }`}
                    >
                      <span>{spec.name}</span>
                      {isSelected && <span>✓</span>}
                    </button>
                  );
                })}
              </div>

              {/* Custom Disease Input */}
              <div className="pt-1 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={35}
                  value={customSpecialtyInput}
                  onChange={(e) => setCustomSpecialtyInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomSpecialty();
                    }
                  }}
                  placeholder="کوئی دوسرا مرض خود لکھیں (مثال: درد شقیقہ)..."
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={handleAddCustomSpecialty}
                  disabled={!customSpecialtyInput.trim() || signupForm.specialties.length >= 3}
                  className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 text-white text-xs font-bold rounded-xl transition-all shadow-xs shrink-0"
                >
                  + شامل کریں
                </button>
              </div>

            </div>

            {/* Terms Checkbox */}
            <div className="pt-1">
              <label className="flex items-start gap-2 cursor-pointer text-xs text-slate-600">
                <input
                  type="checkbox"
                  required
                  checked={signupForm.agreedToTerms}
                  onChange={(e) => setSignupForm({ ...signupForm, agreedToTerms: e.target.checked })}
                  className="rounded text-blue-600 mt-0.5"
                />
                <span>
                  میں اقرار کرتا ہوں کہ میں ایک مستند طبیب / پریکٹیشنر ہوں اور فراہم کردہ تمام معلومات درست ہیں۔
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={!allStepsDone || !signupForm.agreedToTerms}
              className={`w-full ${
                !allStepsDone || !signupForm.agreedToTerms
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed'
                  : isNavy
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-700 hover:from-blue-700 hover:to-indigo-800 text-white shadow-md active:scale-98'
                    : 'bg-gradient-to-r from-emerald-600 to-teal-700 hover:from-emerald-700 hover:to-teal-800 text-white shadow-md active:scale-98'
              } font-bold py-3.5 rounded-2xl text-sm transition-all font-h2 flex items-center justify-center gap-2`}
            >
              {allStepsDone ? <CheckCircle className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              <span>
                {allStepsDone
                  ? 'رجسٹریشن مکمل کریں اور درخواست جمع کریں'
                  : 'تمام 6 لازمی مراحل مکمل کریں'}
              </span>
            </button>

          </form>
        )}

        {/* ========================================================= */}
        {/* TAB 2 - CONFIRMATION: APPLICATION SUBMITTED SCREEN */}
        {/* ========================================================= */}
        {authMode === 'signup' && signupStep === 'submitted' && (
          <div className="p-6 sm:p-8 space-y-6 text-center">
            
            <div className="w-16 h-16 rounded-3xl bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 border border-amber-200 text-xs px-3 py-1 rounded-full font-bold font-simple">
                <Clock className="w-3.5 h-3.5" />
                <span>درخواست زیرِ جائزہ (Pending Admin Approval)</span>
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-slate-900 font-h2">
                رجسٹریشن کی درخواست کامیابی سے موصول ہو گئی!
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                محترم <strong className="text-slate-900">{registeredDoctorData?.name}</strong>! آپ کا طبیب اکاؤنٹ تیار کر لیا گیا ہے اور رجسٹریشن درخواست ایڈمن پینل کو ارسال کر دی گئی ہے۔
              </p>
            </div>

            <div className="bg-amber-50 border border-amber-200/90 rounded-2xl p-4 text-right space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900 font-simple">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>ایڈمن پینل منظوری کا نوٹس:</span>
              </div>
              <p className="text-xs text-amber-800 leading-relaxed font-simple">
                ایڈمن کے جائزے اور منظوری (Approval) کے بعد آپ کا پروفائل خود بخود ویب سائٹ اور ڈاکٹر ڈائریکٹری پر لائیو (پبلش) ہو جائے گا۔ اس دوران آپ اپنے ڈیش بورڈ میں مطب کی ترتیبات دیکھ سکتے ہیں۔
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2 font-simple">
              <button
                type="button"
                onClick={handleFinishAndOpenDashboard}
                className={`flex-1 ${isNavy ? 'bg-blue-600 hover:bg-blue-700' : 'bg-emerald-600 hover:bg-emerald-700'} text-white text-xs font-bold py-3.5 rounded-2xl transition-all shadow-md`}
              >
                طبیب ڈیش بورڈ کھولیں (Open Dashboard)
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold py-3.5 rounded-2xl transition-all"
              >
                ویب سائٹ پر واپس جائیں (Close)
              </button>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
